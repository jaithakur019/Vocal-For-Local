import React, { useState } from 'react';
import { Check, Upload, X, Plus, BookOpen, Download, Layers, Sun, Moon } from 'lucide-react';
import {
  ACCENT_COLORS,
  BusinessProfile,
  CURRENCIES,
  CurrencyCode,
  DUE_TERM_OPTIONS,
  InvoiceTemplateId,
  PAYMENT_METHODS,
  ThemeMode,
  UserAccount,
} from '../types/invoice';

interface TemplatesViewProps {
  businessProfile: BusinessProfile;
  onUpdateProfile: (profile: BusinessProfile) => void;
  onCreateInvoice: () => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  businessProfile,
  onUpdateProfile,
  onCreateInvoice,
}) => {
  const templates: { id: InvoiceTemplateId; title: string; subtitle: string }[] = [
    {
      id: 'centered-business',
      title: 'Centered Business',
      subtitle:
        'Logo and business identity centered at the top, Bill From & Bill To in the left/right corners, and the invoice summary bar below.',
    },
    {
      id: 'modern-split',
      title: 'Modern Split',
      subtitle:
        'Bold dark header banner with left-aligned business info and right-aligned invoice metadata, split party cards, and accent-colored table.',
    },
  ];

  const selectTemplate = (id: InvoiceTemplateId) => {
    onUpdateProfile({ ...businessProfile, preferredTemplate: id });
  };

  const selectAccent = (hex: string) => {
    onUpdateProfile({ ...businessProfile, preferredAccentColor: hex });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
            Invoice Templates
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Choose between two distinct invoice layouts and your default brand accent color.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateInvoice}
          className="h-10 px-4 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium inline-flex items-center gap-2 ui-transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Use in New Invoice</span>
        </button>
      </div>

      {/* Default Accent Color Picker */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Default Brand Accent Color
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Applied to invoice highlights, borders, and total amounts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {ACCENT_COLORS.map((swatch) => {
            const active = businessProfile.preferredAccentColor === swatch.hex;
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => selectAccent(swatch.hex)}
                title={swatch.label}
                style={{ backgroundColor: swatch.hex }}
                className={`w-8 h-8 rounded-full flex items-center justify-center ui-transition cursor-pointer ${
                  active
                    ? 'ring-2 ring-offset-2 dark:ring-offset-slate-900 ring-slate-900 dark:ring-white scale-105'
                    : 'hover:scale-105'
                }`}
              >
                {active && <Check className="w-4 h-4 text-white" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2 Distinct Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {templates.map((tpl) => {
          const isSelected = businessProfile.preferredTemplate === tpl.id;
          const accent = businessProfile.preferredAccentColor || '#7C3AED';
          const isCentered = tpl.id === 'centered-business';
          return (
            <div
              key={tpl.id}
              className={`bg-white dark:bg-slate-900 rounded-xl border p-6 flex flex-col justify-between ui-transition ${
                isSelected
                  ? 'border-violet-600 ring-2 ring-violet-600/15'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-5 mb-5">
                  <div className="bg-white border border-slate-200 rounded-md overflow-hidden shadow-2xs">
                    {isCentered ? (
                      <div className="p-4 space-y-3">
                        <div className="h-1.5 w-full rounded-full" style={{ backgroundColor: accent }} />
                        <div className="flex flex-col items-center gap-1.5 pb-2 border-b border-slate-100">
                          <div className="w-6 h-6 rounded bg-slate-200" />
                          <div className="w-24 h-2 bg-slate-900 rounded" />
                          <div className="w-32 h-1.5 bg-slate-300 rounded" />
                        </div>
                        <div className="flex justify-between pt-1">
                          <div className="space-y-1">
                            <div className="w-10 h-1.5 bg-slate-300 rounded" />
                            <div className="w-16 h-2 bg-slate-700 rounded" />
                          </div>
                          <div className="space-y-1 flex flex-col items-end">
                            <div className="w-10 h-1.5 bg-slate-300 rounded" />
                            <div className="w-16 h-2 bg-slate-700 rounded" />
                          </div>
                        </div>
                        <div className="h-5 bg-slate-50 border border-slate-200 rounded" />
                        <div className="h-3.5 bg-slate-900 rounded-xs" />
                        <div className="h-2 bg-slate-100 rounded-xs" />
                      </div>
                    ) : (
                      <div className="space-y-3 pb-4">
                        <div className="bg-[#0A0A0F] px-4 py-3.5 flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="w-20 h-2.5 bg-white rounded" />
                            <div className="w-14 h-1.5 bg-slate-400 rounded" />
                          </div>
                          <div className="space-y-1 flex flex-col items-end">
                            <div className="w-10 h-1.5 rounded" style={{ backgroundColor: accent }} />
                            <div className="w-16 h-2 bg-white rounded" />
                          </div>
                        </div>
                        <div className="px-4 grid grid-cols-2 gap-2.5">
                          <div className="h-8 bg-slate-50 border border-slate-200 rounded p-1.5">
                            <div className="w-12 h-1.5 bg-slate-400 rounded" />
                          </div>
                          <div className="h-8 bg-slate-50 border border-slate-200 rounded p-1.5">
                            <div className="w-12 h-1.5 bg-slate-400 rounded" />
                          </div>
                        </div>
                        <div className="px-4 space-y-1.5">
                          <div className="h-3.5 rounded-xs" style={{ backgroundColor: accent }} />
                          <div className="h-2 bg-slate-100 rounded-xs" />
                          <div className="h-2 bg-slate-100 rounded-xs w-3/4" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {tpl.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {tpl.subtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => selectTemplate(tpl.id)}
                className={`mt-5 w-full h-10 rounded-lg text-xs font-medium ui-transition cursor-pointer ${
                  isSelected
                    ? 'bg-violet-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {isSelected ? 'Active Default Template' : 'Set as Default'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SettingsViewProps {
  user: UserAccount;
  businessProfile: BusinessProfile;
  themeMode: ThemeMode;
  onToggleTheme: (mode: ThemeMode) => void;
  onSaveSettings: (user: UserAccount, profile: BusinessProfile) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  businessProfile,
  themeMode,
  onToggleTheme,
  onSaveSettings,
}) => {
  const [fullName, setFullName] = useState(user.fullName);
  const [roleTitle, setRoleTitle] = useState(user.roleTitle);
  const [phone, setPhone] = useState(user.phone);

  const [businessName, setBusinessName] = useState(businessProfile.businessName);
  const [businessEmail, setBusinessEmail] = useState(businessProfile.businessEmail);
  const [businessPhone, setBusinessPhone] = useState(businessProfile.businessPhone);
  const [addressLine, setAddressLine] = useState(businessProfile.addressLine);
  const [city, setCity] = useState(businessProfile.city);
  const [stateRegion, setStateRegion] = useState(businessProfile.state);
  const [postalCode, setPostalCode] = useState(businessProfile.postalCode);
  const [country, setCountry] = useState(businessProfile.country);
  const [taxId, setTaxId] = useState(businessProfile.taxId);
  const [logoDataUrl, setLogoDataUrl] = useState(businessProfile.logoDataUrl);

  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(
    businessProfile.defaultCurrency
  );
  const [defaultDueDays, setDefaultDueDays] = useState<number>(
    typeof businessProfile.defaultDueDays === 'number' ? businessProfile.defaultDueDays : 14
  );
  const [defaultTaxRate, setDefaultTaxRate] = useState(String(businessProfile.defaultTaxRate));
  const [invoicePrefix, setInvoicePrefix] = useState(businessProfile.invoicePrefix);
  const [defaultPaymentMethod, setDefaultPaymentMethod] = useState(
    businessProfile.defaultPaymentMethod
  );
  const [upiId, setUpiId] = useState(businessProfile.upiId ?? '');
  const [defaultTerms, setDefaultTerms] = useState(businessProfile.defaultTerms);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedUser: UserAccount = {
      ...user,
      fullName: fullName.trim() || user.fullName,
      roleTitle: roleTitle.trim(),
      phone: phone.trim(),
    };
    const updatedProfile: BusinessProfile = {
      ...businessProfile,
      businessName: businessName.trim(),
      businessEmail: businessEmail.trim(),
      businessPhone: businessPhone.trim(),
      addressLine: addressLine.trim(),
      city: city.trim(),
      state: stateRegion.trim(),
      postalCode: postalCode.trim(),
      country: country.trim(),
      taxId: taxId.trim(),
      upiId: defaultPaymentMethod === 'UPI' ? upiId.trim() : businessProfile.upiId,
      logoDataUrl,
      defaultCurrency,
      defaultDueDays,
      defaultTaxRate: Math.max(0, Math.min(100, Number(defaultTaxRate) || 0)),
      invoicePrefix: invoicePrefix.trim().toUpperCase() || 'VFL',
      defaultPaymentMethod,
      defaultTerms,
    };
    onSaveSettings(updatedUser, updatedProfile);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Update your appearance, personal details, business profile, and invoice defaults.
        </p>
      </div>

      {/* Appearance / Theme Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Appearance
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Switch between crisp Light mode and high-contrast Dark mode across your workspace.
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onToggleTheme('light')}
            className={`px-4 py-2 rounded-md text-xs font-medium inline-flex items-center gap-2 ui-transition cursor-pointer ${
              themeMode === 'light'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Light Mode</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleTheme('dark')}
            className={`px-4 py-2 rounded-md text-xs font-medium inline-flex items-center gap-2 ui-transition cursor-pointer ${
              themeMode === 'dark'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark Mode</span>
          </button>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Account Card */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Personal Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Role / Title
              </label>
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </section>

        {/* Business Profile Card */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Business Profile
          </h2>

          <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-16 h-16 rounded-xl border border-dashed border-violet-300 dark:border-violet-700 bg-violet-50/40 dark:bg-violet-950/20 flex items-center justify-center overflow-hidden shrink-0">
              {logoDataUrl ? (
                <img src={logoDataUrl} alt="Logo" className="w-full h-full object-contain p-1" />
              ) : (
                <Upload className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              )}
            </div>
            <div className="flex items-center gap-3">
              <label className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                Change Logo
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setLogoDataUrl('')}
                  className="inline-flex items-center gap-1 text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Business Name
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Business Email
              </label>
              <input
                type="email"
                value={businessEmail}
                onChange={(e) => setBusinessEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Business Phone
              </label>
              <input
                type="tel"
                value={businessPhone}
                onChange={(e) => setBusinessPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Street Address
              </label>
              <input
                type="text"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                State / Province
              </label>
              <input
                type="text"
                value={stateRegion}
                onChange={(e) => setStateRegion(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Postal Code
              </label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Country
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Tax / GST / Registration ID
              </label>
              <input
                type="text"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </section>

        {/* Billing Defaults */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Billing Defaults
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Currency
              </label>
              <select
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              >
                {Object.values(CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Default Due Date Terms
              </label>
              <select
                value={defaultDueDays}
                onChange={(e) => setDefaultDueDays(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              >
                {DUE_TERM_OPTIONS.map((opt) => (
                  <option key={opt.days} value={opt.days}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Default Tax (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={defaultTaxRate}
                onChange={(e) => setDefaultTaxRate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Invoice Number Prefix
              </label>
              <input
                type="text"
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num uppercase text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className={defaultPaymentMethod === 'UPI' ? '' : 'sm:col-span-2'}>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Default Payment Method
              </label>
              <select
                value={defaultPaymentMethod}
                onChange={(e) => setDefaultPaymentMethod(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            {defaultPaymentMethod === 'UPI' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Default UPI ID
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourbusiness@upi"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white"
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Default Terms &amp; Conditions
              </label>
              <textarea
                rows={3}
                value={defaultTerms}
                onChange={(e) => setDefaultTerms(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="h-10 px-6 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium ui-transition cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};

export const HelpSupportView: React.FC<{ onCreateInvoice: () => void }> = ({ onCreateInvoice }) => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
          Help &amp; Support
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Quick guide to billing, custom services, and PDF downloads in Vocal For Local.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
          <BookOpen className="w-5 h-5 text-violet-600 dark:text-violet-400" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            1. Multi-Service Billing
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Add unlimited services with custom descriptions, quantities, and rates. Any new service added on an invoice automatically saves to your Services Catalog.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
          <Download className="w-5 h-5 text-violet-600 dark:text-violet-400" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            2. Instant PDF Download
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Click Download Invoice PDF inside the builder, preview modal, or invoice table to generate and download a clean PDF file immediately.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
          <Layers className="w-5 h-5 text-violet-600 dark:text-violet-400" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            3. Templates &amp; UPI
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Switch between Centered Business and Modern Split layouts, customize accent colors, and display your UPI payment details on every bill.
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Ready to issue your next bill?
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Your business profile and billing defaults are automatically applied.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateInvoice}
          className="h-10 px-5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Invoice</span>
        </button>
      </div>
    </div>
  );
};
