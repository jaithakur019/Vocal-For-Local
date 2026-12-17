import React, { useState } from 'react';
import { X, Download, Printer, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { Invoice } from '../types/invoice';
import { InvoicePaper } from './InvoicePaper';
import { StatusText } from './StatusText';
import { downloadInvoicePdf } from '../services/pdfGenerator';

interface InvoicePreviewModalProps {
  invoice: Invoice;
  onClose: () => void;
  onEdit?: (invoice: Invoice) => void;
  onMarkPaid?: (invoice: Invoice) => void;
  onDelete?: (invoiceId: string) => void;
}

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  invoice,
  onClose,
  onEdit,
  onMarkPaid,
  onDelete,
}) => {
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  const handleDownloadPdf = () => {
    downloadInvoicePdf(invoice);
  };

  const handlePrint = () => {
    const isEmbeddedIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    try {
      window.print();
    } catch {
      // ignore if sandbox blocks window.print
    }

    if (isEmbeddedIframe) {
      // Embedded preview iframes often block browser print dialogs; generate a print-ready PDF directly
      downloadInvoicePdf(invoice, { autoPrint: true });
      setPrintNotice(
        'Print-ready PDF downloaded (embedded browser previews restrict the native print dialog).'
      );
      window.setTimeout(() => setPrintNotice(null), 4500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex flex-col overflow-hidden print:static print:inset-auto print:overflow-visible print:bg-white print:block"
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice Preview ${invoice.invoiceNumber}`}
    >
      {/* Top Control Bar (hidden on print) */}
      <div className="no-print bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 h-16 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 ui-transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="font-mono-num text-sm font-semibold text-slate-900 dark:text-white truncate">
                {invoice.invoiceNumber}
              </span>
              <StatusText status={invoice.status} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {invoice.billTo.name || 'Draft Client'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(invoice)}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 ui-transition whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Edit</span>
            </button>
          )}
          {onMarkPaid && invoice.status !== 'paid' && (
            <button
              type="button"
              onClick={() => onMarkPaid(invoice)}
              className="h-9 px-3.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-xs font-medium text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5 ui-transition whitespace-nowrap cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark as Paid</span>
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(invoice.id)}
              title="Delete Invoice"
              className="h-9 px-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/50 text-xs font-medium text-red-600 dark:text-red-400 inline-flex items-center gap-1.5 ui-transition whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            title="Print Invoice"
            className="inline-flex h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 items-center gap-1.5 ui-transition whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="h-9 px-4 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium inline-flex items-center gap-2 ui-transition whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {printNotice && (
        <div className="no-print bg-violet-600 text-white text-xs font-medium px-6 py-2 text-center">
          {printNotice}
        </div>
      )}

      {/* Scrollable Paper Backdrop */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-100 dark:bg-slate-950 print:p-0 print:bg-white print:overflow-visible">
        <InvoicePaper invoice={invoice} />
      </div>
    </div>
  );
};
