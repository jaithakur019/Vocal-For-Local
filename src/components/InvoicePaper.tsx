import React from 'react';
import { CURRENCIES, Invoice } from '../types/invoice';
import { formatMoney } from '../services/repository';

interface InvoicePaperProps {
  invoice: Invoice;
}

export const InvoicePaper: React.FC<InvoicePaperProps> = ({ invoice }) => {
  const sym = CURRENCIES[invoice.currency]?.symbol ?? '$';
  const accent = invoice.accentColor || '#7C3AED';
  const isCentered = invoice.templateId === 'centered-business';

  const balanceDue =
    invoice.status === 'paid'
      ? 0
      : Math.max(0, invoice.totalAmount - (invoice.amountPaid || 0));

  return (
    <div className="print-only-sheet bg-white text-slate-900 border border-slate-200 rounded-xl overflow-hidden shadow-sm max-w-[800px] mx-auto">
      {isCentered ? (
        /* TEMPLATE 1: Centered Business Header + Left/Right Corner Bill From/To + Invoice Bar Below */
        <>
          <div className="h-2 w-full" style={{ backgroundColor: accent }} />
          <div className="px-8 pt-8 pb-6 border-b border-slate-200 text-center">
            {invoice.logoDataUrl && (
              <img
                src={invoice.logoDataUrl}
                alt="Business Logo"
                className="w-16 h-16 object-contain rounded-lg border border-slate-200 p-1.5 mx-auto mb-3"
              />
            )}
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {invoice.billFrom.name || 'Your Business'}
            </h2>
            {invoice.billFrom.address && (
              <p className="mt-1 text-xs text-slate-500 whitespace-pre-line max-w-md mx-auto leading-relaxed">
                {invoice.billFrom.address}
              </p>
            )}
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-500">
              {invoice.billFrom.phone && <span>{invoice.billFrom.phone}</span>}
              {invoice.billFrom.phone && invoice.billFrom.email && <span aria-hidden="true">·</span>}
              {invoice.billFrom.email && <span>{invoice.billFrom.email}</span>}
              {invoice.billFrom.taxId && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">Tax ID: {invoice.billFrom.taxId}</span>
                </>
              )}
            </div>
          </div>

          <div className="p-8 space-y-7">
            {/* Bill From (Left Corner) & Bill To (Right Corner) */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
              <div className="sm:max-w-[46%]">
                <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
                  Bill From
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {invoice.billFrom.name || 'Your Business'}
                </p>
                {invoice.billFrom.address && (
                  <p className="mt-1 text-xs text-slate-500 whitespace-pre-line leading-relaxed">
                    {invoice.billFrom.address}
                  </p>
                )}
                {invoice.billFrom.phone && (
                  <p className="mt-0.5 text-xs text-slate-500">{invoice.billFrom.phone}</p>
                )}
                {invoice.billFrom.email && (
                  <p className="text-xs text-slate-500">{invoice.billFrom.email}</p>
                )}
              </div>

              <div className="sm:max-w-[46%] sm:text-right">
                <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
                  Bill To
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {invoice.billTo.name || 'Client Name'}
                </p>
                {invoice.billTo.address && (
                  <p className="mt-1 text-xs text-slate-500 whitespace-pre-line leading-relaxed">
                    {invoice.billTo.address}
                  </p>
                )}
                {invoice.billTo.phone && (
                  <p className="mt-0.5 text-xs text-slate-500">{invoice.billTo.phone}</p>
                )}
                {invoice.billTo.email && (
                  <p className="text-xs text-slate-500">{invoice.billTo.email}</p>
                )}
              </div>
            </div>

            {/* Invoice Metadata Strip Below */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Invoice Number
                </p>
                <p className="mt-1 font-mono-num text-sm font-semibold" style={{ color: accent }}>
                  {invoice.invoiceNumber}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Issue Date
                </p>
                <p className="mt-1 font-mono-num text-xs font-medium text-slate-900">
                  {invoice.issueDate}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Due Date
                </p>
                <p className="mt-1 font-mono-num text-xs font-medium text-slate-900">
                  {invoice.dueDate}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Amount Due
                </p>
                <p className="mt-1 font-mono-num text-sm font-semibold text-slate-900">
                  {formatMoney(balanceDue, sym)}
                </p>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* TEMPLATE 2: Modern Split (Dark Banner Header + Side-by-Side Cards + Colored Table Header) */
        <>
          <div className="bg-[#0A0A0F] text-white px-8 py-8 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
            <div className="flex items-start gap-4">
              {invoice.logoDataUrl && (
                <img
                  src={invoice.logoDataUrl}
                  alt="Business Logo"
                  className="w-14 h-14 object-contain rounded-lg bg-white p-1.5 shrink-0"
                />
              )}
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  {invoice.billFrom.name || 'Your Business'}
                </h2>
                {invoice.billFrom.address && (
                  <p className="mt-1 text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                    {invoice.billFrom.address}
                  </p>
                )}
                <div className="mt-1.5 text-xs text-slate-400 space-y-0.5">
                  {invoice.billFrom.phone && <p>{invoice.billFrom.phone}</p>}
                  {invoice.billFrom.email && <p>{invoice.billFrom.email}</p>}
                  {invoice.billFrom.taxId && (
                    <p className="font-mono-num">Tax ID: {invoice.billFrom.taxId}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="sm:text-right">
              <p
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: accent === '#0F172A' ? '#A78BFA' : accent }}
              >
                Invoice
              </p>
              <p className="mt-1 font-mono-num text-xl font-semibold text-white">
                {invoice.invoiceNumber}
              </p>
              <div className="mt-3 text-xs text-slate-300 space-y-1 font-mono-num">
                <p>Issued: {invoice.issueDate}</p>
                <p>Due: {invoice.dueDate}</p>
              </div>
            </div>
          </div>

          <div className="px-8 pt-7 pb-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/60">
              <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
                Bill From
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {invoice.billFrom.name || 'Your Business'}
              </p>
              {invoice.billFrom.email && (
                <p className="text-xs text-slate-500 mt-0.5">{invoice.billFrom.email}</p>
              )}
              {invoice.billFrom.phone && (
                <p className="text-xs text-slate-500">{invoice.billFrom.phone}</p>
              )}
            </div>

            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/60">
              <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
                Bill To
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {invoice.billTo.name || 'Client Name'}
              </p>
              {invoice.billTo.address && (
                <p className="mt-0.5 text-xs text-slate-500 whitespace-pre-line">
                  {invoice.billTo.address}
                </p>
              )}
              {(invoice.billTo.phone || invoice.billTo.email) && (
                <p className="mt-0.5 text-xs text-slate-500">
                  {[invoice.billTo.phone, invoice.billTo.email].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
          </div>
        </>
      )}

      {/* Shared Line Items Table & Totals */}
      <div className="px-8 pb-8 pt-4 space-y-7">
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className="text-xs font-medium text-white"
                style={{ backgroundColor: isCentered ? '#0A0A0F' : accent }}
              >
                <th className="py-3 px-4">Service &amp; Description</th>
                <th className="py-3 px-4 text-right">Qty</th>
                <th className="py-3 px-4 text-right">Rate</th>
                <th className="py-3 px-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {invoice.lineItems.map((item) => {
                const title = item.serviceName || item.description || 'Service';
                const desc = item.serviceName && item.description ? item.description : '';
                return (
                  <tr key={item.id}>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">{title}</p>
                      {desc && <p className="text-xs text-slate-500 mt-0.5">{desc}</p>}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-slate-600 align-top">
                      {item.quantity}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-slate-600 align-top">
                      {formatMoney(item.rate, sym)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-medium text-slate-900 align-top">
                      {formatMoney(item.quantity * item.rate, sym)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals & Payment Details */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pt-1">
          <div className="sm:col-span-7 space-y-4">
            {invoice.paymentMethod && (
              <div>
                <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
                  Payment Method
                </p>
                <p className="mt-1 text-xs font-medium text-slate-800">
                  {invoice.paymentMethod}
                  {invoice.upiId ? ` · UPI ID: ${invoice.upiId}` : ''}
                </p>
              </div>
            )}
            {invoice.terms && (
              <div>
                <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
                  Terms &amp; Conditions
                </p>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed whitespace-pre-line">
                  {invoice.terms}
                </p>
              </div>
            )}
          </div>

          <div className="sm:col-span-5 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono-num">{formatMoney(invoice.subtotal, sym)}</span>
            </div>
            {invoice.discountAmount > 0 && (
              <div className="flex items-center justify-between text-slate-600">
                <span>Discount</span>
                <span className="font-mono-num text-emerald-700">
                  -{formatMoney(invoice.discountAmount, sym)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-slate-600">
              <span>Tax ({invoice.taxRate}%)</span>
              <span className="font-mono-num">{formatMoney(invoice.taxAmount, sym)}</span>
            </div>
            <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between font-semibold text-slate-900 text-base">
              <span>Total</span>
              <span className="font-mono-num" style={{ color: accent }}>
                {formatMoney(invoice.totalAmount, sym)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
