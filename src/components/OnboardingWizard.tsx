import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Upload, X, Building2, User, Sliders } from 'lucide-react';
import { BrandMark } from './BrandMark';
import {
  BusinessProfile,
  CURRENCIES,
  CurrencyCode,
  DUE_TERM_OPTIONS,
  PAYMENT_METHODS,
  UserAccount,
} from '../types/invoice';
import { AuthRepository, BusinessProfileRepository } from '../services/repository';

interface OnboardingWizardProps {
  user: UserAccount;
  onComplete: (updatedUser: UserAccount, profile: BusinessProfile) => void;
  onSignOut: () => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  user,
  onComplete,
  onSignOut,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Personal Details
  const [fullName, setFullName] = useState(user.fullName || '');
  const [roleTitle, setRoleTitle] = useState(user.roleTitle || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [personalEmail, setPersonalEmail] = useState(user.email || '');

  // Step 2: Business Details
  const [businessName, setBusinessName] = useState('');
  const [businessEmail, setBusinessEmail] = useState(user.email || '');
  const [businessPhone, setBusinessPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [stateRegion, setStateRegion] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [taxId, setTaxId] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState('');

  // Step 3: Billing Defaults
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>('USD');
  const [defaultTaxRate, setDefaultTaxRate] = useState('0');
  const [defaultDueDays, setDefaultDueDays] = useState<number>(14);
  const [invoicePrefix, setInvoicePrefix] = useState('VFL');
  const [defaultPaymentMethod, setDefaultPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [upiId, setUpiId] = useState('');
  const [defaultTerms, setDefaultTerms] = useState(
    'Payment is due as per invoice terms. Thank you for supporting our local business.'
  );

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Logo image must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (!phone.trim()) {
        setError('Please enter your contact phone number.');
        return;
      }
      if (!businessPhone) setBusinessPhone(phone);
      setStep(2);
      return;
    }

    if (step === 2) {
      if (businessName.trim().length < 2) {
        setError('Please enter your business name.');
        return;
      }
      if (!addressLine.trim() || !city.trim() || !country.trim()) {
        setError('Please enter your business street address, city, and country.');
        return;
      }
      setStep(3);
    }
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const parsedTax = Math.max(0, Math.min(100, Number(defaultTaxRate) || 0));

      const updatedUser: UserAccount = await AuthRepository.updateUser({
        ...user,
        fullName: fullName.trim(),
        roleTitle: roleTitle.trim(),
        phone: phone.trim(),
        email: personalEmail.trim().toLowerCase() || user.email,
        onboardingCompleted: true,
      });

      const profile: BusinessProfile = await BusinessProfileRepository.save({
        userId: updatedUser.id,
        businessName: businessName.trim(),
        businessEmail: businessEmail.trim() || updatedUser.email,
        businessPhone: businessPhone.trim() || phone.trim(),
        addressLine: addressLine.trim(),
        city: city.trim(),
        state: stateRegion.trim(),
        postalCode: postalCode.trim(),
        country: country.trim(),
        taxId: taxId.trim(),
        upiId: defaultPaymentMethod === 'UPI' ? upiId.trim() : '',
        logoDataUrl,
        defaultCurrency,
        defaultTaxRate: parsedTax,
        defaultDueDays,
        defaultPaymentMethod,
        defaultTerms: defaultTerms.trim(),
        invoicePrefix: invoicePrefix.trim().toUpperCase() || 'VFL',
        preferredTemplate: 'centered-business',
        preferredAccentColor: '#7C3AED',
      });

      onComplete(updatedUser, profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save onboarding details.');
    } finally {
      setSubmitting(false);
    }
  };

  const stepsMeta = [
    { id: 1, title: 'Personal Details', icon: User },
    { id: 2, title: 'Business Profile', icon: Building2 },
    { id: 3, title: 'Billing Defaults', icon: Sliders },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 sm:px-10 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandMark size={30} />
          <span className="font-display font-semibold text-slate-900 tracking-tight whitespace-nowrap shrink-0">
            Vocal For Local
          </span>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="text-sm text-slate-500 hover:text-slate-900 font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          Sign Out
        </button>
      </header>

      <main className="flex-1 flex items-start justify-center px-4 sm:px-6 py-10 sm:py-14">
        <div className="w-full max-w-2xl">
          <div className="mb-8">
            <p className="text-xs font-medium text-violet-700 mb-2">
              Workspace Setup · Step {step} of 3
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              {step === 1 && 'Tell us about yourself'}
              {step === 2 && 'Set up your business details'}
              {step === 3 && 'Configure your invoice defaults'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              {step === 1 && 'Your personal contact information keeps your account and correspondence organized.'}
              {step === 2 && 'This information automatically appears in the Bill From section of your invoices.'}
              {step === 3 && 'Choose your currency, due-date terms, tax rate, and payment method.'}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {stepsMeta.map((item) => {
                const Icon = item.icon;
                const isDone = step > item.id;
                const isCurrent = step === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2.5 p-3 rounded-lg border text-sm ui-transition ${
                      isCurrent
                        ? 'border-violet-600 bg-white text-slate-900 font-medium'
                        : isDone
                        ? 'border-emerald-200 bg-emerald-50/50 text-emerald-800'
                        : 'border-slate-200 bg-white/60 text-slate-400'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-violet-600 text-white'
                          : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isDone ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                    </span>
                    <span className="truncate">{item.title}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={step === 3 ? handleFinish : (e) => { e.preventDefault(); handleNext(); }}
            className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
          >
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Your Role / Title
                  </label>
                  <input
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="e.g. Founder, Consultant"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Phone Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Account Email
                  </label>
                  <input
                    type="email"
                    value={personalEmail}
                    onChange={(e) => setPersonalEmail(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-100">
                  <div className="w-20 h-20 rounded-xl border border-dashed border-violet-300 bg-violet-50/50 flex items-center justify-center overflow-hidden shrink-0">
                    {logoDataUrl ? (
                      <img
                        src={logoDataUrl}
                        alt="Business Logo"
                        className="w-full h-full object-contain p-1.5"
                      />
                    ) : (
                      <Upload className="w-5 h-5 text-violet-600" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-900">Business Logo (Optional)</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      PNG or JPG up to 2 MB. Appears at the top of your PDF invoices.
                    </p>
                    <div className="mt-2.5 flex items-center gap-3">
                      <label className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer ui-transition">
                        Upload Logo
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
                          className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Business / Brand Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Sharma Design Studio"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Business Email
                    </label>
                    <input
                      type="email"
                      value={businessEmail}
                      onChange={(e) => setBusinessEmail(e.target.value)}
                      placeholder="billing@company.com"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Business Phone
                    </label>
                    <input
                      type="tel"
                      value={businessPhone}
                      onChange={(e) => setBusinessPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Street Address <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={addressLine}
                      onChange={(e) => setAddressLine(e.target.value)}
                      placeholder="123 Market Street, Suite 200"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      City <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      State / Province
                    </label>
                    <input
                      type="text"
                      value={stateRegion}
                      onChange={(e) => setStateRegion(e.target.value)}
                      placeholder="State"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Postal / ZIP Code
                    </label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="Postal Code"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Country <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Country"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Tax / GST / Registration ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={taxId}
                      onChange={(e) => setTaxId(e.target.value)}
                      placeholder="e.g. GSTIN / EIN / VAT"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm font-mono-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Default Currency
                  </label>
                  <select
                    value={defaultCurrency}
                    onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  >
                    {Object.values(CURRENCIES).map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Default Due Date Terms
                  </label>
                  <select
                    value={defaultDueDays}
                    onChange={(e) => setDefaultDueDays(Number(e.target.value))}
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  >
                    {DUE_TERM_OPTIONS.map((opt) => (
                      <option key={opt.days} value={opt.days}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Default Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={defaultTaxRate}
                    onChange={(e) => setDefaultTaxRate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 font-mono-num text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Invoice Number Prefix
                  </label>
                  <input
                    type="text"
                    value={invoicePrefix}
                    onChange={(e) => setInvoicePrefix(e.target.value)}
                    maxLength={8}
                    placeholder="VFL"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 font-mono-num uppercase text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>

                <div className={defaultPaymentMethod === 'UPI' ? '' : 'sm:col-span-2'}>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Default Payment Method
                  </label>
                  <select
                    value={defaultPaymentMethod}
                    onChange={(e) => setDefaultPaymentMethod(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                {defaultPaymentMethod === 'UPI' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Default UPI ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourbusiness@upi"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 font-mono-num text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Default Terms &amp; Conditions
                  </label>
                  <textarea
                    rows={3}
                    value={defaultTerms}
                    onChange={(e) => setDefaultTerms(e.target.value)}
                    className="w-full p-3.5 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep((s) => (s === 3 ? 2 : 1));
                  }}
                  className="h-10 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 inline-flex items-center gap-2 ui-transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : (
                <div />
              )}

              {step < 3 ? (
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium inline-flex items-center gap-2 ui-transition cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 px-6 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2 ui-transition cursor-pointer"
                >
                  <span>{submitting ? 'Saving Workspace...' : 'Complete Setup & Open Dashboard'}</span>
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};
