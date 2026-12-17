import {
  BusinessProfile,
  Client,
  CurrencyCode,
  DashboardKPIs,
  Invoice,
  InvoiceLineItem,
  InvoiceStatus,
  InvoiceTemplateId,
  ServiceItem,
  ThemeMode,
  UserAccount,
} from '../types/invoice';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const THEME_STORAGE_KEY = 'vfl_theme_mode_v1';

// Clear any legacy local-only invoice/user keys from earlier local prototype
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem('vfl_invoices_v1');
  } catch {
    // ignore storage errors
  }
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeTemplateId(templateId?: string): InvoiceTemplateId {
  if (
    templateId === 'modern-split' ||
    templateId === 'executive-dark' ||
    templateId === 'editorial-split'
  ) {
    return 'modern-split';
  }
  return 'centered-business';
}

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function resolveEffectiveStatus(invoice: Invoice): InvoiceStatus {
  if (invoice.status === 'paid' || invoice.status === 'draft') {
    return invoice.status;
  }
  const today = getLocalDateString();
  if (invoice.dueDate && invoice.dueDate < today) {
    return 'overdue';
  }
  return 'pending';
}

function normalizeInvoiceAmounts(invoice: Invoice): Invoice {
  const status = resolveEffectiveStatus(invoice);
  const totalAmount = Math.max(0, Number(invoice.totalAmount) || 0);
  const rawPaid = Math.max(0, Number(invoice.amountPaid) || 0);
  const amountPaid = status === 'paid' ? totalAmount : Math.min(totalAmount, rawPaid);

  return {
    ...invoice,
    status,
    totalAmount,
    amountPaid,
    templateId: normalizeTemplateId(invoice.templateId),
  };
}

interface ProfileRow {
  user_id: string;
  email: string;
  full_name: string;
  phone: string;
  role_title: string;
  onboarding_completed: boolean;
  business_name: string;
  business_email: string;
  business_phone: string;
  address_line: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  tax_id: string;
  upi_id: string;
  logo_data_url: string;
  default_currency: string;
  default_tax_rate: number;
  default_due_days: number;
  default_payment_method: string;
  default_terms: string;
  invoice_prefix: string;
  preferred_template: string;
  preferred_accent_color: string;
  created_at: string;
  updated_at?: string;
}

function mapProfileRowToUser(row: ProfileRow): UserAccount {
  return {
    id: row.user_id,
    email: row.email || '',
    fullName: row.full_name || '',
    phone: row.phone || '',
    roleTitle: row.role_title || '',
    onboardingCompleted: Boolean(row.onboarding_completed),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

function mapProfileRowToBusiness(row: ProfileRow): BusinessProfile | null {
  if (!row.onboarding_completed && !row.business_name) {
    return null;
  }
  return {
    userId: row.user_id,
    businessName: row.business_name || '',
    businessEmail: row.business_email || '',
    businessPhone: row.business_phone || '',
    addressLine: row.address_line || '',
    city: row.city || '',
    state: row.state || '',
    postalCode: row.postal_code || '',
    country: row.country || '',
    taxId: row.tax_id || '',
    upiId: row.upi_id || '',
    logoDataUrl: row.logo_data_url || '',
    defaultCurrency: (row.default_currency as CurrencyCode) || 'USD',
    defaultTaxRate: Number(row.default_tax_rate) || 0,
    defaultDueDays: typeof row.default_due_days === 'number' ? row.default_due_days : 14,
    defaultPaymentMethod: row.default_payment_method || 'UPI',
    defaultTerms: row.default_terms || '',
    invoicePrefix: row.invoice_prefix || 'VFL',
    preferredTemplate: normalizeTemplateId(row.preferred_template),
    preferredAccentColor: row.preferred_accent_color || '#7C3AED',
  };
}

function formatSupabaseError(err: unknown, fallback: string): string {
  const msg =
    typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message: unknown }).message)
      : '';
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  if (code === '42P01' || code === 'PGRST205') {
    return 'Database tables are not ready yet. Please run the setup SQL in your Supabase SQL Editor.';
  }
  if (msg.toLowerCase().includes('email not confirmed')) {
    return 'Please verify your email address using the link sent to your inbox before signing in.';
  }
  if (msg.toLowerCase().includes('invalid login credentials')) {
    return 'Invalid email or password. Make sure you have created an account first.';
  }
  if (msg.toLowerCase().includes('user already registered')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'over_email_send_rate_limit' || msg.toLowerCase().includes('email rate limit')) {
    return 'We could not send your verification email right now. Please try again in a few minutes.';
  }
  if (code === 'email_address_not_authorized') {
    return 'We could not send a verification email to this address yet. Please try again later or contact support.';
  }
  if (code === 'over_request_rate_limit' || msg.toLowerCase().includes('rate limit')) {
    return 'Please wait a few seconds before trying again.';
  }
  return msg || fallback;
}

async function ensureProfileRow(params: {
  userId: string;
  email: string;
  fullName?: string;
}): Promise<ProfileRow> {
  const { data: existing, error: selectErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', params.userId)
    .maybeSingle();

  if (selectErr) {
    throw new Error(formatSupabaseError(selectErr, 'Unable to load user profile.'), {
      cause: selectErr,
    });
  }

  if (existing) {
    return existing as ProfileRow;
  }

  const { data: inserted, error: insertErr } = await supabase
    .from('profiles')
    .upsert(
      {
        user_id: params.userId,
        email: params.email,
        full_name: params.fullName || '',
        onboarding_completed: false,
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (insertErr || !inserted) {
    throw new Error(formatSupabaseError(insertErr, 'Unable to initialize user profile.'), {
      cause: insertErr,
    });
  }

  return inserted as ProfileRow;
}

export const ThemeRepository = {
  get(): ThemeMode {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  },
  save(mode: ThemeMode): void {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  },
};

export const AuthRepository = {
  async getSessionAccount(): Promise<{
    user: UserAccount | null;
    profile: BusinessProfile | null;
  }> {
    if (!isSupabaseConfigured) {
      return { user: null, profile: null };
    }
    const {
      data: { session },
      error: sessionErr,
    } = await supabase.auth.getSession();

    if (sessionErr || !session?.user) {
      return { user: null, profile: null };
    }

    const row = await ensureProfileRow({
      userId: session.user.id,
      email: session.user.email || '',
      fullName: String(session.user.user_metadata?.full_name || ''),
    });

    return {
      user: mapProfileRowToUser(row),
      profile: mapProfileRowToBusiness(row),
    };
  },

  async signUp(params: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<{
    user?: UserAccount;
    profile?: BusinessProfile | null;
    confirmationRequired?: boolean;
    message?: string;
    error?: string;
  }> {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase configuration is missing.' };
    }
    const normalizedEmail = params.email.trim().toLowerCase();
    const cleanName = params.fullName.trim();

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: params.password,
      options: {
        data: { full_name: cleanName },
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) {
      return { error: formatSupabaseError(error, 'Unable to create account.') };
    }

    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { error: 'An account with this email already exists. Please sign in instead.' };
    }

    if (data.session && data.user) {
      try {
        const row = await ensureProfileRow({
          userId: data.user.id,
          email: normalizedEmail,
          fullName: cleanName,
        });
        return {
          user: mapProfileRowToUser(row),
          profile: mapProfileRowToBusiness(row),
        };
      } catch (err) {
        return { error: formatSupabaseError(err, 'Account created, but profile setup failed.') };
      }
    }

    return {
      confirmationRequired: true,
      message:
        'Account created! Please check your email inbox and click the verification link before signing in.',
    };
  },

  async signIn(params: {
    email: string;
    password: string;
  }): Promise<{
    user?: UserAccount;
    profile?: BusinessProfile | null;
    error?: string;
  }> {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase configuration is missing.' };
    }
    const normalizedEmail = params.email.trim().toLowerCase();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: params.password,
    });

    if (error || !data.user) {
      return { error: formatSupabaseError(error, 'Unable to sign in.') };
    }

    try {
      const row = await ensureProfileRow({
        userId: data.user.id,
        email: data.user.email || normalizedEmail,
        fullName: String(data.user.user_metadata?.full_name || ''),
      });
      return {
        user: mapProfileRowToUser(row),
        profile: mapProfileRowToBusiness(row),
      };
    } catch (err) {
      return { error: formatSupabaseError(err, 'Signed in, but unable to load workspace profile.') };
    }
  },

  async updateUser(updated: UserAccount): Promise<UserAccount> {
    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          user_id: updated.id,
          email: updated.email,
          full_name: updated.fullName,
          phone: updated.phone,
          role_title: updated.roleTitle,
          onboarding_completed: updated.onboardingCompleted,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(formatSupabaseError(error, 'Failed to update account details.'), {
        cause: error,
      });
    }
    return mapProfileRowToUser(data as ProfileRow);
  },

  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  },
};

export const BusinessProfileRepository = {
  async getByUserId(userId: string): Promise<BusinessProfile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      throw new Error(formatSupabaseError(error, 'Unable to load business profile.'), {
        cause: error,
      });
    }
    if (!data) return null;
    return mapProfileRowToBusiness(data as ProfileRow);
  },

  async save(profile: BusinessProfile): Promise<BusinessProfile> {
    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          user_id: profile.userId,
          business_name: profile.businessName,
          business_email: profile.businessEmail,
          business_phone: profile.businessPhone,
          address_line: profile.addressLine,
          city: profile.city,
          state: profile.state,
          postal_code: profile.postalCode,
          country: profile.country,
          tax_id: profile.taxId,
          upi_id: profile.upiId || '',
          logo_data_url: profile.logoDataUrl || '',
          default_currency: profile.defaultCurrency,
          default_tax_rate: Number(profile.defaultTaxRate) || 0,
          default_due_days: typeof profile.defaultDueDays === 'number' ? profile.defaultDueDays : 14,
          default_payment_method: profile.defaultPaymentMethod,
          default_terms: profile.defaultTerms,
          invoice_prefix: profile.invoicePrefix,
          preferred_template: normalizeTemplateId(profile.preferredTemplate),
          preferred_accent_color: profile.preferredAccentColor || '#7C3AED',
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(formatSupabaseError(error, 'Failed to save business profile.'), {
        cause: error,
      });
    }
    return (
      mapProfileRowToBusiness(data as ProfileRow) || {
        ...profile,
        preferredTemplate: normalizeTemplateId(profile.preferredTemplate),
      }
    );
  },
};

interface ClientRow {
  id: string;
  user_id: string;
  name: string;
  company_name: string;
  email: string;
  phone: string;
  address: string;
  tax_id: string;
  created_at: string;
}

function mapClientRow(row: ClientRow): Client {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    companyName: row.company_name || '',
    email: row.email || '',
    phone: row.phone || '',
    address: row.address || '',
    taxId: row.tax_id || '',
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export const ClientRepository = {
  async listByUserId(userId: string): Promise<Client[]> {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(formatSupabaseError(error, 'Unable to load clients.'), { cause: error });
    }
    return (data as ClientRow[] | null)?.map(mapClientRow) ?? [];
  },

  async upsert(client: Client): Promise<Client> {
    const { data, error } = await supabase
      .from('clients')
      .upsert(
        {
          id: client.id,
          user_id: client.userId,
          name: client.name,
          company_name: client.companyName || '',
          email: client.email || '',
          phone: client.phone || '',
          address: client.address || '',
          tax_id: client.taxId || '',
          created_at: client.createdAt || new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(formatSupabaseError(error, 'Failed to save client.'), { cause: error });
    }
    return mapClientRow(data as ClientRow);
  },

  async remove(clientId: string): Promise<void> {
    const { error } = await supabase.from('clients').delete().eq('id', clientId);
    if (error) {
      throw new Error(formatSupabaseError(error, 'Failed to delete client.'), { cause: error });
    }
  },
};

interface ServiceRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  default_rate: number;
  unit_label: string;
  created_at: string;
}

function mapServiceRow(row: ServiceRow): ServiceItem {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description || '',
    defaultRate: Number(row.default_rate) || 0,
    unitLabel: row.unit_label || 'Service',
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export const ServiceRepository = {
  async listByUserId(userId: string): Promise<ServiceItem[]> {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(formatSupabaseError(error, 'Unable to load services.'), { cause: error });
    }
    return (data as ServiceRow[] | null)?.map(mapServiceRow) ?? [];
  },

  async upsert(service: ServiceItem): Promise<ServiceItem> {
    const { data, error } = await supabase
      .from('services')
      .upsert(
        {
          id: service.id,
          user_id: service.userId,
          name: service.name,
          description: service.description || '',
          default_rate: Number(service.defaultRate) || 0,
          unit_label: service.unitLabel || 'Service',
          created_at: service.createdAt || new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(formatSupabaseError(error, 'Failed to save service.'), { cause: error });
    }
    return mapServiceRow(data as ServiceRow);
  },

  async syncFromInvoiceLineItems(
    userId: string,
    lineItems: InvoiceLineItem[],
    currentServices?: ServiceItem[]
  ): Promise<ServiceItem[]> {
    const existing = currentServices ?? (await this.listByUserId(userId));
    const existingNames = new Set(existing.map((s) => s.name.trim().toLowerCase()));

    const additions: ServiceRow[] = [];
    for (const item of lineItems) {
      const cleanName = (item.serviceName || '').trim() || (item.description || '').trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      if (existingNames.has(key)) continue;

      existingNames.add(key);
      additions.push({
        id: generateId('svc'),
        user_id: userId,
        name: cleanName,
        description: (item.serviceName ? item.description : '').trim(),
        default_rate: Number(item.rate) || 0,
        unit_label: 'Service',
        created_at: new Date().toISOString(),
      });
    }

    if (additions.length > 0) {
      const { error } = await supabase.from('services').upsert(additions, { onConflict: 'id' });
      if (error) {
        throw new Error(formatSupabaseError(error, 'Failed to sync services catalog.'), {
          cause: error,
        });
      }
    }

    return this.listByUserId(userId);
  },

  async remove(serviceId: string): Promise<void> {
    const { error } = await supabase.from('services').delete().eq('id', serviceId);
    if (error) {
      throw new Error(formatSupabaseError(error, 'Failed to delete service.'), { cause: error });
    }
  },
};

interface InvoiceRow {
  id: string;
  user_id: string;
  invoice_number: string;
  status: string;
  issue_date: string;
  due_date: string;
  bill_from: Invoice['billFrom'];
  bill_to: Invoice['billTo'];
  client_id: string | null;
  logo_data_url: string;
  line_items: InvoiceLineItem[];
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  amount_paid: number;
  payment_method: string;
  upi_id: string | null;
  terms: string;
  currency: string;
  accent_color: string;
  template_id: string;
  created_at: string;
  paid_at: string | null;
}

function mapInvoiceRow(row: InvoiceRow): Invoice {
  return normalizeInvoiceAmounts({
    id: row.id,
    userId: row.user_id,
    invoiceNumber: row.invoice_number,
    status: (row.status as InvoiceStatus) || 'pending',
    issueDate: row.issue_date,
    dueDate: row.due_date,
    billFrom: row.bill_from || { name: '', address: '', phone: '', email: '' },
    billTo: row.bill_to || { name: '', address: '', phone: '', email: '' },
    clientId: row.client_id || undefined,
    logoDataUrl: row.logo_data_url || '',
    lineItems: Array.isArray(row.line_items) ? row.line_items : [],
    subtotal: Number(row.subtotal) || 0,
    taxRate: Number(row.tax_rate) || 0,
    taxAmount: Number(row.tax_amount) || 0,
    discountAmount: Number(row.discount_amount) || 0,
    totalAmount: Number(row.total_amount) || 0,
    amountPaid: Number(row.amount_paid) || 0,
    paymentMethod: row.payment_method || '',
    upiId: row.upi_id || undefined,
    terms: row.terms || '',
    currency: (row.currency as CurrencyCode) || 'USD',
    accentColor: row.accent_color || '#7C3AED',
    templateId: normalizeTemplateId(row.template_id),
    createdAt: row.created_at || new Date().toISOString(),
    paidAt: row.paid_at || undefined,
  });
}

export const InvoiceRepository = {
  async listByUserId(userId: string): Promise<Invoice[]> {
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(formatSupabaseError(error, 'Unable to load invoices.'), { cause: error });
    }
    return (data as InvoiceRow[] | null)?.map(mapInvoiceRow) ?? [];
  },

  async upsert(invoice: Invoice): Promise<Invoice> {
    const normalized = normalizeInvoiceAmounts(invoice);
    const { data, error } = await supabase
      .from('invoices')
      .upsert(
        {
          id: normalized.id,
          user_id: normalized.userId,
          invoice_number: normalized.invoiceNumber,
          status: normalized.status,
          issue_date: normalized.issueDate,
          due_date: normalized.dueDate,
          bill_from: normalized.billFrom,
          bill_to: normalized.billTo,
          client_id: normalized.clientId || null,
          logo_data_url: normalized.logoDataUrl || '',
          line_items: normalized.lineItems,
          subtotal: Number(normalized.subtotal) || 0,
          tax_rate: Number(normalized.taxRate) || 0,
          tax_amount: Number(normalized.taxAmount) || 0,
          discount_amount: Number(normalized.discountAmount) || 0,
          total_amount: Number(normalized.totalAmount) || 0,
          amount_paid: Number(normalized.amountPaid) || 0,
          payment_method: normalized.paymentMethod || '',
          upi_id: normalized.upiId || null,
          terms: normalized.terms || '',
          currency: normalized.currency,
          accent_color: normalized.accentColor,
          template_id: normalized.templateId,
          created_at: normalized.createdAt || new Date().toISOString(),
          paid_at: normalized.paidAt || null,
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(formatSupabaseError(error, 'Failed to save invoice.'), { cause: error });
    }
    return mapInvoiceRow(data as InvoiceRow);
  },

  async remove(invoiceId: string): Promise<void> {
    const { error } = await supabase.from('invoices').delete().eq('id', invoiceId);
    if (error) {
      throw new Error(formatSupabaseError(error, 'Failed to delete invoice.'), { cause: error });
    }
  },

  getNextInvoiceNumberFromList(existing: Invoice[], prefix = 'VFL'): string {
    const year = new Date().getFullYear();
    const cleanPrefix = prefix.trim().replace(/[^A-Za-z0-9-]/g, '').toUpperCase() || 'VFL';
    let seq = existing.length + 1;
    const usedNumbers = new Set(existing.map((i) => i.invoiceNumber.toUpperCase()));
    let candidate = `${cleanPrefix}-${year}-${String(seq).padStart(4, '0')}`;
    while (usedNumbers.has(candidate)) {
      seq += 1;
      candidate = `${cleanPrefix}-${year}-${String(seq).padStart(4, '0')}`;
    }
    return candidate;
  },
};

export function computeDashboardKPIs(invoices: Invoice[]): DashboardKPIs {
  let totalInvoices = 0;
  let draftCount = 0;
  let paidCount = 0;
  let pendingCount = 0;
  let overdueCount = 0;

  let totalBilled = 0;
  let totalCollected = 0;
  let totalOverdue = 0;
  let totalCurrentReceivables = 0;

  for (const inv of invoices) {
    const status = resolveEffectiveStatus(inv);
    const totalAmount = Math.max(0, Number(inv.totalAmount) || 0);
    const amountPaid = Math.max(0, Number(inv.amountPaid) || 0);

    totalInvoices += 1;

    if (status === 'draft') {
      draftCount += 1;
      continue;
    }

    totalBilled += totalAmount;

    if (status === 'paid') {
      paidCount += 1;
      totalCollected += totalAmount;
    } else if (status === 'overdue') {
      overdueCount += 1;
      const paid = Math.min(totalAmount, amountPaid);
      const balance = Math.max(0, totalAmount - paid);
      totalCollected += paid;
      totalOverdue += balance;
    } else {
      pendingCount += 1;
      const paid = Math.min(totalAmount, amountPaid);
      const balance = Math.max(0, totalAmount - paid);
      totalCollected += paid;
      totalCurrentReceivables += balance;
    }
  }

  return {
    totalInvoices,
    draftCount,
    paidCount,
    pendingCount,
    overdueCount,
    totalBilled,
    totalCollected,
    totalOverdue,
    totalCurrentReceivables,
    totalUnpaid: totalOverdue + totalCurrentReceivables,
  };
}

export function formatMoney(amount: number, currencySymbol = '$'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currencySymbol}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
