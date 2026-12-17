import React, { useCallback, useEffect, useState } from 'react';
import { Menu, Plus, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  BusinessProfile,
  Client,
  Invoice,
  NavSection,
  ServiceItem,
  ThemeMode,
  UserAccount,
} from './types/invoice';
import {
  AuthRepository,
  BusinessProfileRepository,
  ClientRepository,
  generateId,
  InvoiceRepository,
  ServiceRepository,
  ThemeRepository,
} from './services/repository';
import { supabase } from './lib/supabase';
import { AuthView } from './components/AuthView';
import { OnboardingWizard } from './components/OnboardingWizard';
import { Sidebar } from './components/Sidebar';
import { BrandMark } from './components/BrandMark';
import { OverviewDashboard } from './components/OverviewDashboard';
import { InvoicesLedger } from './components/InvoicesLedger';
import { InvoiceBuilder } from './components/InvoiceBuilder';
import { InvoicePreviewModal } from './components/InvoicePreviewModal';
import { ClientsView } from './components/ClientsView';
import { ServicesView } from './components/ServicesView';
import {
  HelpSupportView,
  SettingsView,
  TemplatesView,
} from './components/TemplatesAndSettingsViews';

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [businessProfile, setBusinessProfile] = useState<BusinessProfile | null>(null);

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => ThemeRepository.get());
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  const showError = useCallback((err: unknown, fallback: string) => {
    const msg = err instanceof Error ? err.message : fallback;
    setErrorBanner(msg);
  }, []);

  // Apply Dark Mode class cleanly to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    ThemeRepository.save(themeMode);
  }, [themeMode]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigateToSection = useCallback((section: NavSection) => {
    setPreviewInvoice(null);
    if (section !== 'create-invoice') {
      setEditingInvoice(null);
    }
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadWorkspaceData = useCallback(
    async (userId: string) => {
      try {
        setErrorBanner(null);
        const [profile, clientList, serviceList, invoiceList] = await Promise.all([
          BusinessProfileRepository.getByUserId(userId),
          ClientRepository.listByUserId(userId),
          ServiceRepository.listByUserId(userId),
          InvoiceRepository.listByUserId(userId),
        ]);
        setBusinessProfile(profile);
        setClients(clientList);
        setServices(serviceList);
        setInvoices(invoiceList);
      } catch (err) {
        showError(err, 'Unable to load workspace data from Supabase.');
      }
    },
    [showError]
  );

  // Restore authenticated Supabase session & listen for auth state changes
  useEffect(() => {
    let mounted = true;

    const initSession = async () => {
      try {
        const { user: sessionUser, profile } = await AuthRepository.getSessionAccount();
        if (!mounted) return;
        setUser(sessionUser);
        setBusinessProfile(profile);
        if (sessionUser && sessionUser.onboardingCompleted) {
          await loadWorkspaceData(sessionUser.id);
        }
      } catch (err) {
        if (mounted) {
          showError(err, 'Unable to verify session.');
        }
      } finally {
        if (mounted) {
          setAuthChecking(false);
        }
      }
    };

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setBusinessProfile(null);
        setClients([]);
        setServices([]);
        setInvoices([]);
        setEditingInvoice(null);
        setPreviewInvoice(null);
        setActiveSection('overview');
        window.location.hash = '#/signin';
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadWorkspaceData, showError]);

  useEffect(() => {
    if (authChecking) return;
    if (user && user.onboardingCompleted) {
      if (
        window.location.hash === '#/signin' ||
        window.location.hash === '#/signup' ||
        window.location.hash === '#/onboarding' ||
        !window.location.hash
      ) {
        window.location.hash = '#/overview';
      }
    } else if (!user) {
      if (window.location.hash !== '#/signup') {
        window.location.hash = '#/signin';
      }
    }
  }, [authChecking, user]);

  const handleAuthenticated = async (
    authedUser: UserAccount,
    profile?: BusinessProfile | null
  ) => {
    setErrorBanner(null);
    setUser(authedUser);
    if (profile !== undefined) {
      setBusinessProfile(profile);
    }
    if (authedUser.onboardingCompleted) {
      await loadWorkspaceData(authedUser.id);
      navigateToSection('overview');
      window.location.hash = '#/overview';
    } else {
      window.location.hash = '#/onboarding';
    }
  };

  const handleOnboardingComplete = async (
    updatedUser: UserAccount,
    profile: BusinessProfile
  ) => {
    setUser(updatedUser);
    setBusinessProfile(profile);
    await loadWorkspaceData(updatedUser.id);
    navigateToSection('overview');
    window.location.hash = '#/overview';
    showToast('Workspace setup complete. Welcome to Vocal For Local!');
  };

  const handleSignOut = async () => {
    await AuthRepository.signOut();
    setUser(null);
    setBusinessProfile(null);
    setClients([]);
    setServices([]);
    setInvoices([]);
    setEditingInvoice(null);
    setPreviewInvoice(null);
    setActiveSection('overview');
    window.location.hash = '#/signin';
    showToast('Signed out.');
  };

  const handleStartNewInvoice = () => {
    setPreviewInvoice(null);
    setEditingInvoice(null);
    setActiveSection('create-invoice');
    window.location.hash = '#/invoices/new';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditInvoice = (invoice: Invoice) => {
    setPreviewInvoice(null);
    setEditingInvoice(invoice);
    setActiveSection('create-invoice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveInvoice = async (invoice: Invoice) => {
    try {
      setErrorBanner(null);
      const saved = await InvoiceRepository.upsert(invoice);
      if (user) {
        const [updatedServices, updatedInvoices] = await Promise.all([
          ServiceRepository.syncFromInvoiceLineItems(user.id, saved.lineItems, services),
          InvoiceRepository.listByUserId(user.id),
        ]);
        setServices(updatedServices);
        setInvoices(updatedInvoices);
      }
      setEditingInvoice(null);
      setPreviewInvoice(null);
      setActiveSection('invoices');
      window.location.hash = '#/invoices';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(
        saved.status === 'draft'
          ? `Draft ${saved.invoiceNumber} saved.`
          : `Invoice ${saved.invoiceNumber} saved.`
      );
    } catch (err) {
      showError(err, 'Unable to save invoice.');
    }
  };

  const handleMarkPaid = async (invoice: Invoice) => {
    try {
      setErrorBanner(null);
      const updated: Invoice = {
        ...invoice,
        status: 'paid',
        amountPaid: invoice.totalAmount,
        paidAt: new Date().toISOString(),
      };
      const saved = await InvoiceRepository.upsert(updated);
      if (user) {
        setInvoices(await InvoiceRepository.listByUserId(user.id));
      }
      if (previewInvoice?.id === saved.id) {
        setPreviewInvoice(saved);
      }
      showToast(`Invoice ${saved.invoiceNumber} marked as Paid.`);
    } catch (err) {
      showError(err, 'Unable to mark invoice as Paid.');
    }
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    try {
      setErrorBanner(null);
      await InvoiceRepository.remove(invoiceId);
      if (user) {
        setInvoices(await InvoiceRepository.listByUserId(user.id));
      }
      if (previewInvoice?.id === invoiceId) {
        setPreviewInvoice(null);
      }
      showToast('Invoice deleted.');
    } catch (err) {
      showError(err, 'Unable to delete invoice.');
    }
  };

  const handleSaveClient = async (client: Client) => {
    try {
      setErrorBanner(null);
      await ClientRepository.upsert(client);
      if (user) {
        setClients(await ClientRepository.listByUserId(user.id));
      }
      showToast(`Client ${client.name} saved.`);
    } catch (err) {
      showError(err, 'Unable to save client.');
    }
  };

  const handleQuickSaveClient = async (
    partial: Omit<Client, 'id' | 'userId' | 'createdAt'>
  ): Promise<Client> => {
    const created: Client = {
      ...partial,
      id: generateId('cli'),
      userId: user!.id,
      createdAt: new Date().toISOString(),
    };
    const saved = await ClientRepository.upsert(created);
    setClients(await ClientRepository.listByUserId(user!.id));
    showToast(`Saved ${saved.name} to Clients.`);
    return saved;
  };

  const handleDeleteClient = async (clientId: string) => {
    try {
      setErrorBanner(null);
      await ClientRepository.remove(clientId);
      if (user) {
        setClients(await ClientRepository.listByUserId(user.id));
      }
      showToast('Client removed.');
    } catch (err) {
      showError(err, 'Unable to remove client.');
    }
  };

  const handleSaveService = async (service: ServiceItem) => {
    try {
      setErrorBanner(null);
      await ServiceRepository.upsert(service);
      if (user) {
        setServices(await ServiceRepository.listByUserId(user.id));
      }
      showToast(`Service ${service.name} saved.`);
    } catch (err) {
      showError(err, 'Unable to save service.');
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    try {
      setErrorBanner(null);
      await ServiceRepository.remove(serviceId);
      if (user) {
        setServices(await ServiceRepository.listByUserId(user.id));
      }
      showToast('Service removed.');
    } catch (err) {
      showError(err, 'Unable to delete service.');
    }
  };

  const handleUpdateProfile = async (nextProfile: BusinessProfile) => {
    try {
      setErrorBanner(null);
      const saved = await BusinessProfileRepository.save(nextProfile);
      setBusinessProfile(saved);
      showToast('Template & brand defaults updated.');
    } catch (err) {
      showError(err, 'Unable to update defaults.');
    }
  };

  const handleSaveSettings = async (nextUser: UserAccount, nextProfile: BusinessProfile) => {
    try {
      setErrorBanner(null);
      const [savedUser, savedProfile] = await Promise.all([
        AuthRepository.updateUser(nextUser),
        BusinessProfileRepository.save(nextProfile),
      ]);
      setUser(savedUser);
      setBusinessProfile(savedProfile);
      showToast('Settings saved.');
    } catch (err) {
      showError(err, 'Unable to save settings.');
    }
  };

  // 0. Checking active Supabase session
  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090B10]">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandMark size={36} />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Verifying your account...
          </p>
        </div>
      </div>
    );
  }

  // 1. Strict Auth Gate: Only authenticated users can access onboarding or workspace
  if (!user) {
    return <AuthView onAuthenticated={handleAuthenticated} />;
  }

  // 2. Automatic First-Time Onboarding Flow (only shown before completion, never a sidebar tab)
  if (!user.onboardingCompleted || !businessProfile) {
    return (
      <OnboardingWizard
        user={user}
        onComplete={handleOnboardingComplete}
        onSignOut={handleSignOut}
      />
    );
  }

  // 3. Main SaaS Workspace
  return (
    <div className="min-h-screen flex print:block bg-slate-50 dark:bg-[#090B10] text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(section) => {
          navigateToSection(section);
          window.location.hash = `#/${section}`;
        }}
        user={user}
        businessProfile={businessProfile}
        themeMode={themeMode}
        onToggleTheme={setThemeMode}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col no-print">
        {/* Mobile Top Bar */}
        <header className="lg:hidden h-14 px-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <BrandMark size={24} />
              <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Vocal For Local
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartNewInvoice}
            className="h-8 px-3 rounded-lg bg-violet-600 text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Invoice</span>
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-5 sm:p-8 max-w-[1320px] w-full mx-auto no-print">
          {errorBanner && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="text-xs font-medium underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewDashboard
              invoices={invoices}
              businessProfile={businessProfile}
              onCreateInvoice={handleStartNewInvoice}
              onPreviewInvoice={(inv) => setPreviewInvoice(inv)}
              onMarkPaid={handleMarkPaid}
              onDeleteInvoice={handleDeleteInvoice}
              onViewAllInvoices={() => navigateToSection('invoices')}
            />
          )}

          {activeSection === 'invoices' && (
            <InvoicesLedger
              invoices={invoices}
              onCreateInvoice={handleStartNewInvoice}
              onEditInvoice={handleEditInvoice}
              onPreviewInvoice={(inv) => setPreviewInvoice(inv)}
              onMarkPaid={handleMarkPaid}
              onDeleteInvoice={handleDeleteInvoice}
            />
          )}

          {activeSection === 'create-invoice' && (
            <InvoiceBuilder
              userId={user.id}
              businessProfile={businessProfile}
              existingInvoices={invoices}
              clients={clients}
              services={services}
              editingInvoice={editingInvoice}
              onCancel={() => navigateToSection('invoices')}
              onSaveInvoice={handleSaveInvoice}
              onQuickSaveClient={handleQuickSaveClient}
            />
          )}

          {activeSection === 'clients' && (
            <ClientsView
              userId={user.id}
              clients={clients}
              onSaveClient={handleSaveClient}
              onDeleteClient={handleDeleteClient}
            />
          )}

          {activeSection === 'services' && (
            <ServicesView
              userId={user.id}
              businessProfile={businessProfile}
              services={services}
              onSaveService={handleSaveService}
              onDeleteService={handleDeleteService}
            />
          )}

          {activeSection === 'templates' && (
            <TemplatesView
              businessProfile={businessProfile}
              onUpdateProfile={handleUpdateProfile}
              onCreateInvoice={handleStartNewInvoice}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              user={user}
              businessProfile={businessProfile}
              themeMode={themeMode}
              onToggleTheme={setThemeMode}
              onSaveSettings={handleSaveSettings}
            />
          )}

          {activeSection === 'help' && (
            <HelpSupportView onCreateInvoice={handleStartNewInvoice} />
          )}
        </main>
      </div>

      {/* Interactive PDF Preview Modal */}
      {previewInvoice && (
        <InvoicePreviewModal
          invoice={previewInvoice}
          onClose={() => setPreviewInvoice(null)}
          onEdit={handleEditInvoice}
          onMarkPaid={handleMarkPaid}
          onDelete={handleDeleteInvoice}
        />
      )}

      {/* Non-blocking Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 bg-[#0A0A0F] text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-white/10 flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
