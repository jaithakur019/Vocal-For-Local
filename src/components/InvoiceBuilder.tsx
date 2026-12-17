import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Plus,
  Trash2,
  Upload,
  Check,
  Download,
  BookmarkPlus,
  X,
} from 'lucide-react';
import {
  ACCENT_COLORS,
  BusinessProfile,
  Client,
  CURRENCIES,
  CurrencyCode,
  Invoice,
  InvoiceLineItem,
  InvoiceStatus,
  InvoiceTemplateId,
  PAYMENT_METHODS,
  ServiceItem,
} from '../types/invoice';
import {
  formatMoney,
  generateId,
  getLocalDateString,
  InvoiceRepository,
  normalizeTemplateId,
} from '../services/repository';
import { downloadInvoicePdf } from '../services/pdfGenerator';
import { InvoicePreviewModal } from './InvoicePreviewModal';

interface InvoiceBuilderProps {
  userId: string;
  businessProfile: BusinessProfile;
  existingInvoices: Invoice[];
  clients: Client[];
  services: ServiceItem[];
  editingInvoice?: Invoice | null;
  onCancel: () => void;
  onSaveInvoice: (invoice: Invoice) => void | Promise<void>;
  onQuickSaveClient: (client: Omit<Client, 'id' | 'userId' | 'createdAt'>) => Promise<Client>;
}

const TEMPLATE_OPTIONS: { id: InvoiceTemplateId; name: string; desc: string }[] = [
  {
    id: 'centered-business',
    name: 'Centered Business',
    desc: 'Business header centered; Bill From & Bill To in left/right corners; invoice strip below.',
  },
  {
    id: 'modern-split',
    name: 'Modern Split',
    desc: 'Bold dark top banner with side-by-side cards and accent-colored service table.',
  },
];

export const InvoiceBuilder: React.FC<InvoiceBuilderProps> = ({
  userId,
  businessProfile,
  existingInvoices,
  clients,
  services,
  editingInvoice,
  onCancel,
  onSaveInvoice,
  onQuickSaveClient,
}) => {
  // Stable ID prevents duplicate invoices when saving draft, previewing, or downloading
  const [invoiceId] = useState(() => editingInvoice?.id || generateId('inv'));

  const todayDate = new Date();
  const todayStr = getLocalDateString(todayDate);
  const dueDays = typeof businessProfile.defaultDueDays === 'number' ? businessProfile.defaultDueDays : 14;
  const dueDateObj = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() + dueDays);
  const defaultDueDate = getLocalDateString(dueDateObj);

  const formattedBusinessAddress = [
    businessProfile.addressLine,
    [businessProfile.city, businessProfile.state, businessProfile.postalCode]
      .filter(Boolean)
      .join(', '),
    businessProfile.country,
  ]
    .filter(Boolean)
    .join('\n');

  const [invoiceNumber, setInvoiceNumber] = useState(
    editingInvoice?.invoiceNumber ||
      InvoiceRepository.getNextInvoiceNumberFromList(
        existingInvoices,
        businessProfile.invoicePrefix
      )
  );
  const [issueDate, setIssueDate] = useState(editingInvoice?.issueDate || todayStr);
  const [dueDate, setDueDate] = useState(editingInvoice?.dueDate || defaultDueDate);
  const [logoDataUrl, setLogoDataUrl] = useState(
    editingInvoice?.logoDataUrl ?? businessProfile.logoDataUrl ?? ''
  );

  // Bill From (pre-filled from user's onboarding Business Profile)
  const [editingFrom, setEditingFrom] = useState(false);
  const [fromName, setFromName] = useState(
    editingInvoice?.billFrom.name || businessProfile.businessName
  );
  const [fromAddress, setFromAddress] = useState(
    editingInvoice?.billFrom.address || formattedBusinessAddress
  );
  const [fromPhone, setFromPhone] = useState(
    editingInvoice?.billFrom.phone || businessProfile.businessPhone
  );
  const [fromEmail, setFromEmail] = useState(
    editingInvoice?.billFrom.email || businessProfile.businessEmail
  );

  // Bill To (completely blank on new invoice)
  const [selectedClientId, setSelectedClientId] = useState(editingInvoice?.clientId || '');
  const [editingTo, setEditingTo] = useState(!editingInvoice?.billTo.name);
  const [toName, setToName] = useState(editingInvoice?.billTo.name || '');
  const [toAddress, setToAddress] = useState(editingInvoice?.billTo.address || '');
  const [toPhone, setToPhone] = useState(editingInvoice?.billTo.phone || '');
  const [toEmail, setToEmail] = useState(editingInvoice?.billTo.email || '');

  // Line Items (starts blank with 1 empty row so user enters their own services & descriptions)
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>(
    editingInvoice?.lineItems?.length
      ? editingInvoice.lineItems.map((li) => ({
          ...li,
          serviceName: li.serviceName || '',
          description: li.description || '',
        }))
      : [
          {
            id: generateId('li'),
            serviceName: '',
            description: '',
            quantity: 1,
            rate: 0,
            total: 0,
          },
        ]
  );

  // Totals & Customization
  const [currency, setCurrency] = useState<CurrencyCode>(
    editingInvoice?.currency || businessProfile.defaultCurrency || 'USD'
  );
  const [taxRate, setTaxRate] = useState<number>(
    editingInvoice?.taxRate ?? businessProfile.defaultTaxRate ?? 0
  );
  const [discountAmount, setDiscountAmount] = useState<number>(
    editingInvoice?.discountAmount ?? 0
  );
  const [paymentMethod, setPaymentMethod] = useState(
    editingInvoice?.paymentMethod || businessProfile.defaultPaymentMethod || PAYMENT_METHODS[0]
  );
  const [upiId, setUpiId] = useState(editingInvoice?.upiId ?? businessProfile.upiId ?? '');
  const [terms, setTerms] = useState(
    editingInvoice?.terms ?? businessProfile.defaultTerms ?? ''
  );
  const [accentColor, setAccentColor] = useState(
    editingInvoice?.accentColor || businessProfile.preferredAccentColor || '#7C3AED'
  );
  const [templateId, setTemplateId] = useState<InvoiceTemplateId>(
    normalizeTemplateId(editingInvoice?.templateId || businessProfile.preferredTemplate)
  );

  const [invoiceStatus, setInvoiceStatus] = useState<'pending' | 'paid' | 'draft'>(
    editingInvoice?.status === 'paid'
      ? 'paid'
      : editingInvoice?.status === 'draft'
        ? 'draft'
        : 'pending'
  );
  const [partialPaidAmount, setPartialPaidAmount] = useState<number>(
    editingInvoice?.amountPaid ?? 0
  );
  const [error, setError] = useState<string | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const sym = CURRENCIES[currency]?.symbol ?? '$';

  const subtotal = useMemo(
    () => lineItems.reduce((sum, item) => sum + item.quantity * item.rate, 0),
    [lineItems]
  );

  const safeDiscount = Math.max(0, Math.min(subtotal, Number(discountAmount) || 0));
  const taxableBase = Math.max(0, subtotal - safeDiscount);
  const safeTaxRate = Math.max(0, Math.min(100, Number(taxRate) || 0));
  const taxAmount = (taxableBase * safeTaxRate) / 100;
  const totalAmount = taxableBase + taxAmount;

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    if (!clientId) {
      setToName('');
      setToAddress('');
      setToPhone('');
      setToEmail('');
      setEditingTo(true);
      return;
    }
    const found = clients.find((c) => c.id === clientId);
    if (found) {
      setToName(found.companyName ? `${found.name} (${found.companyName})` : found.name);
      setToAddress(found.address);
      setToPhone(found.phone);
      setToEmail(found.email);
      setEditingTo(false);
    }
  };

  const handleSaveNewClientInline = async () => {
    if (!toName.trim()) {
      setError('Enter a client name before saving to your Clients directory.');
      return;
    }
    try {
      const created = await onQuickSaveClient({
        name: toName.trim(),
        companyName: '',
        email: toEmail.trim(),
        phone: toPhone.trim(),
        address: toAddress.trim(),
        taxId: '',
      });
      setSelectedClientId(created.id);
      setEditingTo(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save client.');
    }
  };

  const handleLineItemChange = (
    id: string,
    field: 'serviceName' | 'description' | 'quantity' | 'rate',
    value: string
  ) => {
    setLineItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextQty = field === 'quantity' ? Math.max(0, Number(value) || 0) : item.quantity;
        const nextRate = field === 'rate' ? Math.max(0, Number(value) || 0) : item.rate;
        const nextName = field === 'serviceName' ? value : item.serviceName;
        const nextDesc = field === 'description' ? value : item.description;
        return {
          ...item,
          serviceName: nextName,
          description: nextDesc,
          quantity: nextQty,
          rate: nextRate,
          total: nextQty * nextRate,
        };
      })
    );
  };

  const handlePickSavedService = (lineItemId: string, serviceId: string) => {
    const svc = services.find((s) => s.id === serviceId);
    if (!svc) return;
    setLineItems((prev) =>
      prev.map((item) => {
        if (item.id !== lineItemId) return item;
        return {
          ...item,
          serviceId: svc.id,
          serviceName: svc.name,
          description: svc.description || '',
          rate: svc.defaultRate,
          total: item.quantity * svc.defaultRate,
        };
      })
    );
  };

  const handleAddLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: generateId('li'),
        serviceName: '',
        description: '',
        quantity: 1,
        rate: 0,
        total: 0,
      },
    ]);
  };

  const handleRemoveLineItem = (id: string) => {
    setLineItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const buildInvoiceObject = (status: InvoiceStatus): Invoice => {
    const computedPaid =
      status === 'paid'
        ? totalAmount
        : status === 'draft'
          ? 0
          : Math.max(0, Math.min(totalAmount, Number(partialPaidAmount) || 0));

    return {
      id: invoiceId,
      userId,
      invoiceNumber: invoiceNumber.trim() || 'VFL-0001',
      status,
      issueDate,
      dueDate,
      billFrom: {
        name: fromName.trim(),
        address: fromAddress.trim(),
        phone: fromPhone.trim(),
        email: fromEmail.trim(),
        taxId: businessProfile.taxId,
      },
      billTo: {
        name: toName.trim(),
        address: toAddress.trim(),
        phone: toPhone.trim(),
        email: toEmail.trim(),
      },
      clientId: selectedClientId || undefined,
      logoDataUrl,
      lineItems: lineItems.map((li) => ({
        ...li,
        total: li.quantity * li.rate,
      })),
      subtotal,
      taxRate: safeTaxRate,
      taxAmount,
      discountAmount: safeDiscount,
      totalAmount,
      amountPaid: computedPaid,
      paymentMethod,
      upiId: paymentMethod === 'UPI' ? upiId.trim() : undefined,
      terms,
      currency,
      accentColor,
      templateId,
      createdAt: editingInvoice?.createdAt || new Date().toISOString(),
      paidAt: status === 'paid' ? editingInvoice?.paidAt || new Date().toISOString() : undefined,
    };
  };

  const validateAndSubmit = (status: InvoiceStatus, shouldDownloadPdf = false) => {
    setError(null);
    if (!invoiceNumber.trim()) {
      setError('Please enter an invoice number.');
      return;
    }
    if (status !== 'draft' && !toName.trim()) {
      setError('Please enter the client name in Bill To before saving or issuing this invoice.');
      return;
    }
    const hasValidService = lineItems.some(
      (li) => li.serviceName.trim().length > 0 || li.description.trim().length > 0
    );
    if (status !== 'draft' && !hasValidService) {
      setError('Please add at least one service name or description.');
      return;
    }

    const built = buildInvoiceObject(status);
    if (shouldDownloadPdf) {
      downloadInvoicePdf(built);
    }
    onSaveInvoice(built);
  };

  const effectiveActiveStatus: InvoiceStatus =
    invoiceStatus === 'paid' ? 'paid' : invoiceStatus === 'draft' ? 'draft' : 'pending';
  const draftPreviewInvoice = buildInvoiceObject(effectiveActiveStatus);

  return (
    <div className="space-y-6">
      {/* Top Contextual Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Back to invoices"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 ui-transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Invoices <span aria-hidden="true">/</span>{' '}
              <span className="text-slate-900 dark:text-white font-medium">
                {editingInvoice ? `Edit ${editingInvoice.invoiceNumber}` : 'Create Invoice'}
              </span>
            </p>
            <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
              {editingInvoice ? 'Edit Invoice' : 'Create New Invoice'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 ui-transition whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => validateAndSubmit('draft', false)}
            className="h-10 px-4 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 ui-transition whitespace-nowrap cursor-pointer"
          >
            Save as Draft
          </button>
          <button
            type="button"
            onClick={() =>
              validateAndSubmit(invoiceStatus === 'paid' ? 'paid' : 'pending', false)
            }
            className="h-10 px-4 rounded-lg bg-violet-50 dark:bg-violet-950/60 hover:bg-violet-100 dark:hover:bg-violet-900/60 text-xs font-medium text-violet-700 dark:text-violet-300 inline-flex items-center gap-2 ui-transition whitespace-nowrap cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{invoiceStatus === 'paid' ? 'Save as Paid' : 'Save Invoice'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              validateAndSubmit(invoiceStatus === 'paid' ? 'paid' : 'pending', true)
            }
            className="h-10 px-5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium inline-flex items-center gap-2 ui-transition whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Invoice PDF</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Split Workspace: Main Editor + Right Customization Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Main Invoice Editor Paper */}
        <div className="xl:col-span-9 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-8">
          {/* Top Metadata + Logo */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-8 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Invoice Number
                </label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
              </div>
            </div>

            {/* Logo Dropzone */}
            <div className="md:col-span-4 flex flex-col items-stretch">
              <div className="relative h-36 rounded-xl border border-dashed border-violet-300 dark:border-violet-700 bg-violet-50/40 dark:bg-violet-950/20 flex flex-col items-center justify-center p-3 overflow-hidden">
                {logoDataUrl ? (
                  <>
                    <img
                      src={logoDataUrl}
                      alt="Invoice Logo"
                      className="max-h-24 max-w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setLogoDataUrl('')}
                      title="Remove Logo"
                      className="absolute top-2 right-2 p-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer text-center">
                    <Upload className="w-5 h-5 text-violet-600 dark:text-violet-400 mb-1.5" />
                    <span className="text-xs font-medium text-violet-700 dark:text-violet-300">
                      Add Logo
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Bill From & Bill To */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Bill From */}
            <div className="p-5 rounded-xl bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Bill From
                </span>
                <button
                  type="button"
                  onClick={() => setEditingFrom((v) => !v)}
                  className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
                >
                  {editingFrom ? 'Done' : 'Edit'}
                </button>
              </div>
              {editingFrom ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={fromName}
                    onChange={(e) => setFromName(e.target.value)}
                    placeholder="Business Name"
                    className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  <textarea
                    rows={2}
                    value={fromAddress}
                    onChange={(e) => setFromAddress(e.target.value)}
                    placeholder="Business Address"
                    className="w-full p-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={fromPhone}
                      onChange={(e) => setFromPhone(e.target.value)}
                      placeholder="Phone"
                      className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                    <input
                      type="email"
                      value={fromEmail}
                      onChange={(e) => setFromEmail(e.target.value)}
                      placeholder="Email"
                      className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 leading-relaxed">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {fromName || 'Your Business Name'}
                  </p>
                  {fromAddress && <p className="whitespace-pre-line">{fromAddress}</p>}
                  {fromPhone && <p>{fromPhone}</p>}
                  {fromEmail && <p>{fromEmail}</p>}
                </div>
              )}
            </div>

            {/* Bill To (Always starts blank on new invoice) */}
            <div className="p-5 rounded-xl bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-3 gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Bill To
                </span>
                <div className="flex items-center gap-3">
                  {clients.length > 0 && (
                    <select
                      value={selectedClientId}
                      onChange={(e) => handleSelectClient(e.target.value)}
                      aria-label="Select saved client"
                      className="h-7 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200"
                    >
                      <option value="">Enter Manually</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingTo((v) => !v)}
                    className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
                  >
                    {editingTo ? 'Done' : 'Edit'}
                  </button>
                </div>
              </div>

              {editingTo ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={toName}
                    onChange={(e) => setToName(e.target.value)}
                    placeholder="Client Name or Company *"
                    className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  <textarea
                    rows={2}
                    value={toAddress}
                    onChange={(e) => setToAddress(e.target.value)}
                    placeholder="Client Billing Address"
                    className="w-full p-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={toPhone}
                      onChange={(e) => setToPhone(e.target.value)}
                      placeholder="Client Phone"
                      className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                    <input
                      type="email"
                      value={toEmail}
                      onChange={(e) => setToEmail(e.target.value)}
                      placeholder="Client Email"
                      className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  {!selectedClientId && toName.trim() && (
                    <button
                      type="button"
                      onClick={handleSaveNewClientInline}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Save to Clients directory</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 leading-relaxed">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {toName || 'Enter client details'}
                  </p>
                  {toAddress && <p className="whitespace-pre-line">{toAddress}</p>}
                  {toPhone && <p>{toPhone}</p>}
                  {toEmail && <p>{toEmail}</p>}
                </div>
              )}
            </div>
          </div>

          {/* Multi-Service Line Items Table (Service Name + Description + Qty + Rate + Total) */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="bg-[#0A0A0F] text-white px-4 py-3 grid grid-cols-12 gap-3 text-xs font-medium">
              <div className="col-span-12 sm:col-span-6">Service &amp; Description</div>
              <div className="col-span-4 sm:col-span-2 text-right sm:text-left">Qty</div>
              <div className="col-span-4 sm:col-span-2 text-right sm:text-left">Rate</div>
              <div className="col-span-4 sm:col-span-2 text-right">Total</div>
            </div>

            <div className="p-4 space-y-4 bg-white dark:bg-slate-900">
              {lineItems.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-3 items-start pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0"
                >
                  <div className="col-span-12 sm:col-span-6 space-y-2">
                    <input
                      type="text"
                      value={item.serviceName}
                      onChange={(e) =>
                        handleLineItemChange(item.id, 'serviceName', e.target.value)
                      }
                      placeholder="Service name (e.g. Website Design)"
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        handleLineItemChange(item.id, 'description', e.target.value)
                      }
                      placeholder="Description of work or deliverables..."
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/70 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                    {services.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => handlePickSavedService(item.id, e.target.value)}
                        className="text-[11px] text-violet-700 dark:text-violet-400 bg-transparent cursor-pointer focus:outline-none"
                      >
                        <option value="">+ Pick from saved Services</option>
                        {services.map((svc) => (
                          <option key={svc.id} value={svc.id}>
                            {svc.name} ({formatMoney(svc.defaultRate, sym)})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={item.quantity}
                      onChange={(e) =>
                        handleLineItemChange(item.id, 'quantity', e.target.value)
                      }
                      aria-label="Quantity"
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>

                  <div className="col-span-4 sm:col-span-2">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono-num">
                        {sym}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.rate}
                        onChange={(e) => handleLineItemChange(item.id, 'rate', e.target.value)}
                        aria-label="Rate"
                        className="w-full h-10 pl-7 pr-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                  </div>

                  <div className="col-span-4 sm:col-span-2 flex items-center justify-end gap-1.5 h-10">
                    <span className="font-mono-num text-sm font-medium text-slate-900 dark:text-white">
                      {formatMoney(item.quantity * item.rate, sym)}
                    </span>
                    {lineItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLineItem(item.id)}
                        aria-label="Remove line item"
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 ui-transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleAddLineItem}
                  className="inline-flex items-center gap-2 text-xs font-medium text-violet-700 dark:text-violet-400 hover:text-violet-800 py-1.5 px-2.5 rounded-lg hover:bg-violet-50 dark:hover:bg-violet-950/40 ui-transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add another service</span>
                </button>
                <span className="text-[11px] text-slate-400">
                  New services entered here are automatically added to your Services Catalog.
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Split: Payment Method (including UPI) + Terms & Totals */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-2">
            <div className="md:col-span-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>

              {paymentMethod === 'UPI' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    UPI ID (Shown on Invoice)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. yourbusiness@upi"
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Terms &amp; Conditions
                </label>
                <textarea
                  rows={3}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  placeholder="Payment instructions, late fees, or thank-you note..."
                  className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                />
              </div>
            </div>

            <div className="md:col-span-6 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">Subtotal</span>
                <span className="font-mono-num font-medium text-slate-900 dark:text-white">
                  {formatMoney(subtotal, sym)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-slate-600 dark:text-slate-400">Discount</span>
                <div className="relative w-32">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono-num">
                    {sym}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full h-9 pl-7 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-right text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 dark:text-slate-400">Tax</span>
                  <div className="relative w-20">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={taxRate}
                      onChange={(e) => setTaxRate(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full h-8 pl-2.5 pr-6 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-xs text-slate-900 dark:text-white"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      %
                    </span>
                  </div>
                </div>
                <span className="font-mono-num text-slate-900 dark:text-white">
                  {formatMoney(taxAmount, sym)}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Total Amount
                </span>
                <span className="font-mono-num text-xl font-semibold text-violet-700 dark:text-violet-400">
                  {formatMoney(totalAmount, sym)}
                </span>
              </div>

              {/* Payment Status & Collected Amount */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Payment Status
                  </span>
                  <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    {(
                      [
                        { id: 'pending', label: 'Unpaid' },
                        { id: 'paid', label: 'Paid' },
                        { id: 'draft', label: 'Draft' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setInvoiceStatus(opt.id)}
                        className={`px-3 py-1 text-xs font-medium rounded-md ui-transition cursor-pointer ${
                          invoiceStatus === opt.id
                            ? opt.id === 'paid'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {invoiceStatus === 'pending' && (
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Amount Collected (Partial)
                    </span>
                    <div className="relative w-32">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono-num">
                        {sym}
                      </span>
                      <input
                        type="number"
                        min="0"
                        max={totalAmount}
                        step="0.01"
                        value={partialPaidAmount}
                        onChange={(e) =>
                          setPartialPaidAmount(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="w-full h-9 pl-7 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-right text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Customization Rail (Currency, Color, 2 Distinct Templates) */}
        <aside className="xl:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-6">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2.5">
              Accent Color
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {ACCENT_COLORS.map((swatch) => {
                const selected = accentColor === swatch.hex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => setAccentColor(swatch.hex)}
                    title={swatch.label}
                    aria-label={`Select ${swatch.label} color`}
                    style={{ backgroundColor: swatch.hex }}
                    className={`w-7 h-7 rounded-full flex items-center justify-center ui-transition cursor-pointer ${
                      selected
                        ? 'ring-2 ring-offset-2 dark:ring-offset-slate-900 ring-slate-900 dark:ring-white scale-105'
                        : 'hover:scale-105'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2.5">
              Select Template (2 Layouts)
            </p>
            <div className="space-y-3">
              {TEMPLATE_OPTIONS.map((tpl) => {
                const active = templateId === tpl.id;
                const isCentered = tpl.id === 'centered-business';
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    className={`w-full text-left p-3 rounded-xl border ui-transition cursor-pointer ${
                      active
                        ? 'border-violet-600 bg-violet-50/40 dark:bg-violet-950/30 ring-2 ring-violet-600/15'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 hover:border-slate-300'
                    }`}
                  >
                    {/* Visual Mini-Thumbnail Reflecting Exact Structure */}
                    <div className="bg-white border border-slate-200 rounded-md overflow-hidden mb-2.5">
                      {isCentered ? (
                        <div className="p-2.5 space-y-2">
                          <div className="h-1 w-full rounded-full" style={{ backgroundColor: accentColor }} />
                          <div className="flex flex-col items-center gap-1 py-1 border-b border-slate-100">
                            <div className="w-4 h-4 rounded bg-slate-200" />
                            <div className="w-16 h-1.5 bg-slate-800 rounded" />
                          </div>
                          <div className="flex justify-between">
                            <div className="w-10 h-2 bg-slate-200 rounded" />
                            <div className="w-10 h-2 bg-slate-200 rounded" />
                          </div>
                          <div className="h-2.5 bg-slate-900 rounded-xs" />
                        </div>
                      ) : (
                        <div className="space-y-2 pb-2.5">
                          <div className="bg-[#0A0A0F] px-2.5 py-2 flex items-center justify-between">
                            <div className="w-10 h-2 bg-white rounded" />
                            <div className="w-8 h-2 rounded" style={{ backgroundColor: accentColor }} />
                          </div>
                          <div className="px-2.5 grid grid-cols-2 gap-1.5">
                            <div className="h-3 bg-slate-100 border border-slate-200 rounded-xs" />
                            <div className="h-3 bg-slate-100 border border-slate-200 rounded-xs" />
                          </div>
                          <div className="px-2.5">
                            <div className="h-2.5 rounded-xs" style={{ backgroundColor: accentColor }} />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {tpl.name}
                      </span>
                      {active && (
                        <span className="text-[11px] font-medium text-violet-700 dark:text-violet-400">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {tpl.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {showPreviewModal && (
        <InvoicePreviewModal
          invoice={draftPreviewInvoice}
          onClose={() => setShowPreviewModal(false)}
          onMarkPaid={() => {
            setInvoiceStatus('paid');
            setPartialPaidAmount(totalAmount);
            setShowPreviewModal(false);
            validateAndSubmit('paid', false);
          }}
        />
      )}
    </div>
  );
};
