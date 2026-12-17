import React, { useMemo, useState } from 'react';
import {
  Plus,
  FileText,
  IndianRupee,
  DollarSign,
  Euro,
  PoundSterling,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Download,
  Trash2,
  ArrowUpRight,
} from 'lucide-react';
import { BusinessProfile, CURRENCIES, Invoice } from '../types/invoice';
import { computeDashboardKPIs, formatMoney, getLocalDateString } from '../services/repository';
import { downloadInvoicePdf } from '../services/pdfGenerator';
import { StatusText } from './StatusText';

interface OverviewDashboardProps {
  invoices: Invoice[];
  businessProfile: BusinessProfile;
  onCreateInvoice: () => void;
  onPreviewInvoice: (invoice: Invoice) => void;
  onMarkPaid: (invoice: Invoice) => void;
  onDeleteInvoice: (invoiceId: string) => void;
  onViewAllInvoices: () => void;
}

type TimeRange = 'all' | '30d' | 'year';
type CashFlowMode = 'monthly' | 'invoices';

function formatCompactAxis(val: number, symbol: string): string {
  if (val >= 1_000_000) return `${symbol}${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${symbol}${(val / 1_000).toFixed(1)}k`;
  return `${symbol}${Math.round(val)}`;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  invoices,
  businessProfile,
  onCreateInvoice,
  onPreviewInvoice,
  onMarkPaid,
  onDeleteInvoice,
  onViewAllInvoices,
}) => {
  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  const [cashFlowMode, setCashFlowMode] = useState<CashFlowMode>('monthly');
  const [includeDrafts, setIncludeDrafts] = useState(false);
  const [activeBarIdx, setActiveBarIdx] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const currencySymbol = CURRENCIES[businessProfile.defaultCurrency]?.symbol ?? '$';

  const CurrencyIcon = useMemo(() => {
    switch (businessProfile.defaultCurrency) {
      case 'INR':
        return IndianRupee;
      case 'EUR':
        return Euro;
      case 'GBP':
        return PoundSterling;
      case 'USD':
      default:
        return DollarSign;
    }
  }, [businessProfile.defaultCurrency]);

  const filteredInvoices = useMemo(() => {
    if (timeRange === 'all') return invoices;
    const now = new Date();
    if (timeRange === '30d') {
      const cutoffDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
      const cutoff = getLocalDateString(cutoffDate);
      return invoices.filter((inv) => (inv.issueDate || inv.createdAt.slice(0, 10)) >= cutoff);
    }
    const yearPrefix = String(now.getFullYear());
    return invoices.filter((inv) =>
      (inv.issueDate || inv.createdAt.slice(0, 10)).startsWith(yearPrefix)
    );
  }, [invoices, timeRange]);

  const kpis = useMemo(() => computeDashboardKPIs(filteredInvoices), [filteredInvoices]);

  const cashFlowInvoices = useMemo(
    () =>
      filteredInvoices.filter((inv) => (includeDrafts ? true : inv.status !== 'draft')),
    [filteredInvoices, includeDrafts]
  );

  // Build Monthly or Per-Invoice Cash Flow bars
  const cashFlowBars = useMemo(() => {
    if (cashFlowMode === 'invoices') {
      return [...cashFlowInvoices]
        .sort((a, b) => (a.issueDate || a.createdAt).localeCompare(b.issueDate || b.createdAt))
        .slice(-12)
        .map((inv) => {
          const total = Number(inv.totalAmount) || 0;
          const collected = inv.status === 'paid' ? total : Number(inv.amountPaid) || 0;
          return {
            key: inv.id,
            label: inv.invoiceNumber.length > 10 ? inv.invoiceNumber.slice(-7) : inv.invoiceNumber,
            fullLabel: `${inv.invoiceNumber} · ${inv.billTo.name || 'Client'} (${inv.issueDate})`,
            billed: total,
            collected,
          };
        });
    }

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();

    const buckets = months.map((label) => ({
      key: label,
      label,
      fullLabel: `${label} ${currentYear}`,
      billed: 0,
      collected: 0,
    }));

    for (const inv of cashFlowInvoices) {
      const dateStr = (inv.issueDate || inv.createdAt.slice(0, 10)).slice(0, 10);
      const parts = dateStr.split('-').map(Number);
      if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) continue;
      const year = parts[0];
      const monthIdx = parts[1] - 1;
      if (monthIdx < 0 || monthIdx > 11) continue;

      if (year === currentYear || timeRange === 'all') {
        const total = Number(inv.totalAmount) || 0;
        buckets[monthIdx].billed += total;
        if (inv.status === 'paid') {
          buckets[monthIdx].collected += total;
        } else if (inv.amountPaid > 0) {
          buckets[monthIdx].collected += Number(inv.amountPaid) || 0;
        }
      }
    }
    return buckets;
  }, [cashFlowInvoices, cashFlowMode, timeRange]);

  const cashFlowTotals = useMemo(() => {
    let billed = 0;
    let collected = 0;
    for (const inv of cashFlowInvoices) {
      const total = Number(inv.totalAmount) || 0;
      billed += total;
      if (inv.status === 'paid') {
        collected += total;
      } else if (inv.amountPaid > 0) {
        collected += Number(inv.amountPaid) || 0;
      }
    }
    return {
      billed,
      collected,
      outstanding: Math.max(0, billed - collected),
    };
  }, [cashFlowInvoices]);

  const maxChartVal = useMemo(() => {
    const peak = Math.max(...cashFlowBars.map((b) => Math.max(b.billed, b.collected)), 0);
    return peak > 0 ? peak * 1.15 : 100;
  }, [cashFlowBars]);

  const hasInvoices = invoices.length > 0;
  const hasCashFlowEntries = cashFlowBars.some((b) => b.billed > 0 || b.collected > 0);

  const unpaidBase = kpis.totalUnpaid > 0 ? kpis.totalUnpaid : 1;
  const currentRatioPct = kpis.totalUnpaid > 0 ? (kpis.totalCurrentReceivables / unpaidBase) * 100 : 0;
  const overdueRatioPct = kpis.totalUnpaid > 0 ? (kpis.totalOverdue / unpaidBase) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Page Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
            Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Financial summary and invoice activity for {businessProfile.businessName || 'your business'}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: '30d', label: 'Last 30 Days' },
                { id: 'year', label: 'This Year' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTimeRange(opt.id);
                  setActiveBarIdx(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ui-transition whitespace-nowrap shrink-0 cursor-pointer ${
                  timeRange === opt.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onCreateInvoice}
            className="h-10 px-4 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium inline-flex items-center gap-2 ui-transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Invoice</span>
          </button>
        </div>
      </div>

      {/* 4 Core KPI Cards */}
      <section aria-label="Key Financial Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Invoices
            </span>
            <FileText className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          </div>
          <p className="mt-3 font-mono-num text-2xl font-semibold text-slate-900 dark:text-white">
            {kpis.totalInvoices}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {kpis.paidCount} paid · {kpis.pendingCount + kpis.overdueCount} open · {kpis.draftCount} draft
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Billed Amount
            </span>
            <CurrencyIcon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </div>
          <p className="mt-3 font-mono-num text-2xl font-semibold text-slate-900 dark:text-white">
            {formatMoney(kpis.totalBilled, currencySymbol)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {(() => {
              const issuedCount = kpis.totalInvoices - kpis.draftCount;
              if (issuedCount > 0) {
                return `Issued across ${issuedCount} ${issuedCount === 1 ? 'invoice' : 'invoices'}`;
              }
              if (kpis.draftCount > 0) {
                return `${kpis.draftCount} draft (issue or mark paid to bill)`;
              }
              return 'Issued across 0 invoices';
            })()}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Amount Collected
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-3 font-mono-num text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
            {formatMoney(kpis.totalCollected, currencySymbol)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {kpis.totalBilled > 0
              ? `${Math.round((kpis.totalCollected / kpis.totalBilled) * 100)}% collection rate`
              : kpis.totalInvoices > 0
                ? 'Mark an invoice as Paid below'
                : '0% collection rate'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Amount Overdue
            </span>
            <AlertTriangle
              className={`w-4 h-4 ${
                kpis.totalOverdue > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-400'
              }`}
            />
          </div>
          <p
            className={`mt-3 font-mono-num text-2xl font-semibold ${
              kpis.totalOverdue > 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatMoney(kpis.totalOverdue, currencySymbol)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {kpis.overdueCount} overdue {kpis.overdueCount === 1 ? 'invoice' : 'invoices'}
          </p>
        </div>
      </section>

      {/* Cash Flow Chart + Total Receivables Breakdown */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
          {/* Cash Flow Header & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Cash Flow
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Billed vs. collected totals ({cashFlowMode === 'monthly' ? 'Monthly' : 'By Invoice'})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* View Switcher */}
              <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setCashFlowMode('monthly');
                    setActiveBarIdx(null);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ui-transition cursor-pointer ${
                    cashFlowMode === 'monthly'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCashFlowMode('invoices');
                    setActiveBarIdx(null);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ui-transition cursor-pointer ${
                    cashFlowMode === 'invoices'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  By Invoice
                </button>
              </div>

              {/* Include Drafts Toggle */}
              <button
                type="button"
                onClick={() => {
                  setIncludeDrafts((prev) => !prev);
                  setActiveBarIdx(null);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg border ui-transition cursor-pointer ${
                  includeDrafts
                    ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {includeDrafts ? 'Including Drafts' : 'Issued Only'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Interactive Responsive Bar Chart */}
            <div className="lg:col-span-9 flex flex-col justify-between">
              {/* Legend */}
              <div className="flex items-center justify-between gap-4 mb-3 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-violet-600 inline-block" />
                    <span>Billed</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                    <span>Collected</span>
                  </span>
                </div>
                {hasCashFlowEntries && (
                  <span className="font-mono-num text-[11px] text-slate-400">
                    Peak: {formatCompactAxis(maxChartVal / 1.15, currencySymbol)}
                  </span>
                )}
              </div>

              {/* Chart Area */}
              <div className="relative flex gap-3 items-stretch h-52">
                {/* Y-Axis Labels */}
                <div className="w-12 shrink-0 flex flex-col justify-between pb-6 text-right font-mono-num text-[10px] text-slate-400">
                  <span>
                    {hasCashFlowEntries ? formatCompactAxis(maxChartVal, currencySymbol) : `${currencySymbol}0`}
                  </span>
                  <span>
                    {hasCashFlowEntries ? formatCompactAxis(maxChartVal * 0.5, currencySymbol) : `${currencySymbol}0`}
                  </span>
                  <span>{currencySymbol}0</span>
                </div>

                {/* Plot Columns */}
                <div className="relative flex-1 h-full flex flex-col min-w-0">
                  {/* Horizontal Gridlines & Bars */}
                  <div className="relative h-[184px] flex items-end gap-1.5 sm:gap-2 border-b border-slate-200 dark:border-slate-800">
                    <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-slate-200/80 dark:border-slate-800" />
                    <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-slate-200/80 dark:border-slate-800" />

                    {cashFlowBars.length === 0 ? (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                        No invoices in this period
                      </div>
                    ) : (
                      cashFlowBars.map((bar, idx) => {
                        const billedPct =
                          bar.billed > 0
                            ? Math.max(8, Math.min(100, (bar.billed / maxChartVal) * 100))
                            : 0;
                        const collectedPct =
                          bar.collected > 0
                            ? Math.max(8, Math.min(100, (bar.collected / maxChartVal) * 100))
                            : 0;
                        const isActive = activeBarIdx === idx;

                        return (
                          <button
                            key={bar.key}
                            type="button"
                            onMouseEnter={() => setActiveBarIdx(idx)}
                            onMouseLeave={() => setActiveBarIdx(null)}
                            onClick={() => setActiveBarIdx(isActive ? null : idx)}
                            className={`relative flex-1 min-w-0 h-full flex items-end justify-center gap-0.5 sm:gap-1 px-0.5 rounded-t-md ui-transition cursor-pointer ${
                              isActive
                                ? 'bg-slate-100/80 dark:bg-slate-800/60'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                            }`}
                            aria-label={`${bar.fullLabel}: Billed ${formatMoney(bar.billed, currencySymbol)}, Collected ${formatMoney(bar.collected, currencySymbol)}`}
                          >
                            {/* Billed Bar */}
                            <div
                              style={{ height: bar.billed > 0 ? `${billedPct}%` : '3px' }}
                              className={`w-2 sm:w-3 rounded-t-sm ui-transition ${
                                bar.billed > 0
                                  ? 'bg-violet-600'
                                  : 'bg-slate-200/70 dark:bg-slate-800'
                              }`}
                            />
                            {/* Collected Bar */}
                            <div
                              style={{ height: bar.collected > 0 ? `${collectedPct}%` : '3px' }}
                              className={`w-2 sm:w-3 rounded-t-sm ui-transition ${
                                bar.collected > 0
                                  ? 'bg-emerald-600'
                                  : 'bg-slate-200/40 dark:bg-slate-800/60'
                              }`}
                            />
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* X-Axis Labels */}
                  <div className="h-6 flex items-center gap-1.5 sm:gap-2 pt-1.5">
                    {cashFlowBars.map((bar, idx) => (
                      <div
                        key={`lbl-${bar.key}`}
                        className={`flex-1 min-w-0 text-center text-[10px] font-medium truncate ${
                          activeBarIdx === idx
                            ? 'text-violet-700 dark:text-violet-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {bar.label}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Empty overlay only when no cash flow entries exist */}
                {!hasCashFlowEntries && (
                  <div className="absolute inset-0 left-12 bottom-6 flex items-center justify-center bg-white/85 dark:bg-slate-900/85 backdrop-blur-[1px] rounded-lg">
                    <div className="text-center max-w-xs px-4">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {hasInvoices ? 'Only draft invoices found' : 'Your cash flow starts at zero'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {hasInvoices
                          ? 'Include drafts to visualize your draft billing totals, or mark an invoice as issued.'
                          : 'Create your first invoice to see monthly billing and collection activity.'}
                      </p>
                      {hasInvoices && !includeDrafts && (
                        <button
                          type="button"
                          onClick={() => setIncludeDrafts(true)}
                          className="mt-2.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium cursor-pointer ui-transition"
                        >
                          Show Drafts in Cash Flow
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Active Hover / Selected Breakdown Bar (Fixed height to avoid layout jump) */}
              <div className="mt-3 min-h-[38px] flex items-center justify-between gap-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2">
                {activeBarIdx !== null && cashFlowBars[activeBarIdx] ? (
                  <>
                    <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                      {cashFlowBars[activeBarIdx].fullLabel}
                    </span>
                    <div className="flex items-center gap-4 font-mono-num shrink-0">
                      <span className="text-violet-700 dark:text-violet-400">
                        Billed: {formatMoney(cashFlowBars[activeBarIdx].billed, currencySymbol)}
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400">
                        Collected: {formatMoney(cashFlowBars[activeBarIdx].collected, currencySymbol)}
                      </span>
                    </div>
                  </>
                ) : (
                  <span className="text-slate-400">
                    Hover or click any bar to inspect period billing and collections.
                  </span>
                )}
              </div>
            </div>

            {/* Cash Flow Summary Side Numbers */}
            <div className="lg:col-span-3 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-5 grid grid-cols-3 lg:grid-cols-1 gap-4 content-center">
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Billed Volume
                </p>
                <p className="mt-1 font-mono-num text-base font-semibold text-slate-900 dark:text-white">
                  {formatMoney(cashFlowTotals.billed, currencySymbol)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Incoming (Paid)
                </p>
                <p className="mt-1 font-mono-num text-base font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatMoney(cashFlowTotals.collected, currencySymbol)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  Unpaid Balance
                </p>
                <p className="mt-1 font-mono-num text-base font-semibold text-slate-900 dark:text-white">
                  {formatMoney(cashFlowTotals.outstanding, currencySymbol)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Total Receivables Split Card */}
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Total Receivables
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Total unpaid invoices across all clients
            </p>

            <p className="mt-4 font-mono-num text-2xl font-semibold text-slate-900 dark:text-white">
              {formatMoney(kpis.totalUnpaid, currencySymbol)}
            </p>

            <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
              <div
                style={{ width: `${currentRatioPct}%` }}
                className="h-full bg-violet-600 ui-transition"
                title="Current receivables"
              />
              <div
                style={{ width: `${overdueRatioPct}%` }}
                className="h-full bg-red-600 ui-transition"
                title="Overdue receivables"
              />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Current</p>
                <p className="mt-1 font-mono-num text-base font-semibold text-slate-900 dark:text-white">
                  {formatMoney(kpis.totalCurrentReceivables, currencySymbol)}
                </p>
              </div>
              <div>
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">Overdue</p>
                <p className="mt-1 font-mono-num text-base font-semibold text-red-700 dark:text-red-400">
                  {formatMoney(kpis.totalOverdue, currencySymbol)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Collected to date</span>
            <span className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
              {formatMoney(kpis.totalCollected, currencySymbol)}
            </span>
          </div>
        </div>
      </section>

      {/* All Invoices Summary Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              All Invoices
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {hasInvoices
                ? 'Latest billing activity across your account'
                : 'No invoices created yet'}
            </p>
          </div>
          {hasInvoices && (
            <button
              type="button"
              onClick={onViewAllInvoices}
              className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Invoices Page</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {!hasInvoices ? (
          <div className="py-14 px-6 text-center">
            <div className="w-11 h-11 rounded-xl bg-violet-50 dark:bg-violet-950/60 border border-violet-100 dark:border-violet-800 flex items-center justify-center mx-auto text-violet-600 dark:text-violet-400">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-white">
              Your invoice ledger is blank
            </h3>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Create your first invoice manually, add the services you offer, and preview or download a crisp PDF for your client.
            </p>
            <button
              type="button"
              onClick={onCreateInvoice}
              className="mt-5 h-10 px-5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium inline-flex items-center gap-2 ui-transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Your First Invoice</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Invoice Number</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredInvoices.slice(0, 10).map((inv) => {
                  const sym = CURRENCIES[inv.currency]?.symbol ?? currencySymbol;
                  const isConfirming = confirmDeleteId === inv.id;
                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ui-transition"
                    >
                      <td className="py-3.5 px-5 font-mono-num text-xs font-medium text-violet-700 dark:text-violet-400">
                        <button
                          type="button"
                          onClick={() => onPreviewInvoice(inv)}
                          className="hover:underline cursor-pointer"
                        >
                          {inv.invoiceNumber}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-slate-900 dark:text-white font-medium">
                        {inv.billTo.name || 'Unnamed Client'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText status={inv.status} />
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                        {inv.issueDate}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                        {inv.dueDate}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-medium text-slate-900 dark:text-white">
                        {formatMoney(inv.totalAmount, sym)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteInvoice(inv.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1">
                            {inv.status !== 'paid' && (
                              <button
                                type="button"
                                onClick={() => onMarkPaid(inv)}
                                title="Mark as Paid"
                                className="px-2 py-1 rounded-md text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 inline-flex items-center gap-1 ui-transition whitespace-nowrap cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Mark Paid</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onPreviewInvoice(inv)}
                              title="Preview Invoice"
                              className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-violet-700 dark:hover:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/40 ui-transition cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadInvoicePdf(inv)}
                              title="Download PDF"
                              className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-violet-700 dark:hover:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/40 ui-transition cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(inv.id)}
                              title="Delete Invoice"
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 ui-transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
