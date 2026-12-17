export type NavSection =
  | 'overview'
  | 'invoices'
  | 'create-invoice'
  | 'clients'
  | 'services'
  | 'templates'
  | 'settings'
  | 'help';

export type ThemeMode = 'light' | 'dark';

export type InvoiceStatus = 'draft' | 'pending' | 'paid' | 'overdue';

export type InvoiceTemplateId = 'centered-business' | 'modern-split';

export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  pdfPrefix: string;
  label: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', pdfPrefix: '$', label: '$ USD' },
  INR: { code: 'INR', symbol: '₹', pdfPrefix: 'Rs. ', label: '₹ INR' },
  EUR: { code: 'EUR', symbol: '€', pdfPrefix: 'EUR ', label: '€ EUR' },
  GBP: { code: 'GBP', symbol: '£', pdfPrefix: 'GBP ', label: '£ GBP' },
};

export const ACCENT_COLORS = [
  { id: 'violet', label: 'Violet', hex: '#7C3AED' },
  { id: 'indigo', label: 'Indigo', hex: '#4F46E5' },
  { id: 'emerald', label: 'Emerald', hex: '#059669' },
  { id: 'amber', label: 'Amber', hex: '#D97706' },
  { id: 'coral', label: 'Coral', hex: '#E11D48' },
  { id: 'obsidian', label: 'Obsidian', hex: '#0F172A' },
];

export const PAYMENT_METHODS = [
  'UPI',
  'Bank Transfer (ACH / NEFT / Wire)',
  'Credit / Debit Card',
  'PayPal',
  'Cash / Check',
];

export const DUE_TERM_OPTIONS = [
  { days: 0, label: 'Due on Receipt (Same Day)' },
  { days: 7, label: 'Net 7 (7 Days)' },
  { days: 14, label: 'Net 14 (14 Days)' },
  { days: 15, label: 'Net 15 (15 Days)' },
  { days: 30, label: 'Net 30 (30 Days)' },
  { days: 45, label: 'Net 45 (45 Days)' },
];

export interface UserAccount {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  roleTitle: string;
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface BusinessProfile {
  userId: string;
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  taxId: string;
  upiId?: string;
  logoDataUrl: string;
  defaultCurrency: CurrencyCode;
  defaultTaxRate: number;
  defaultDueDays: number;
  defaultPaymentMethod: string;
  defaultTerms: string;
  invoicePrefix: string;
  preferredTemplate: InvoiceTemplateId;
  preferredAccentColor: string;
}

export interface Client {
  id: string;
  userId: string;
  name: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  createdAt: string;
}

export interface ServiceItem {
  id: string;
  userId: string;
  name: string;
  description: string;
  defaultRate: number;
  unitLabel: string;
  createdAt: string;
}

export interface InvoicePartySnapshot {
  name: string;
  address: string;
  phone: string;
  email: string;
  taxId?: string;
}

export interface InvoiceLineItem {
  id: string;
  serviceId?: string;
  serviceName: string;
  description: string;
  quantity: number;
  rate: number;
  total: number;
}

export interface Invoice {
  id: string;
  userId: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  billFrom: InvoicePartySnapshot;
  billTo: InvoicePartySnapshot;
  clientId?: string;
  logoDataUrl?: string;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  amountPaid: number;
  paymentMethod: string;
  upiId?: string;
  terms: string;
  currency: CurrencyCode;
  accentColor: string;
  templateId: InvoiceTemplateId;
  createdAt: string;
  paidAt?: string;
}

export interface DashboardKPIs {
  totalInvoices: number;
  draftCount: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
  totalBilled: number;
  totalCollected: number;
  totalOverdue: number;
  totalCurrentReceivables: number;
  totalUnpaid: number;
}
