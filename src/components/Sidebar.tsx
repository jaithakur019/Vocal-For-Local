import React from 'react';
import {
  LayoutGrid,
  FileText,
  Users,
  Layers,
  LayoutTemplate,
  Settings,
  HelpCircle,
  LogOut,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { BusinessProfile, NavSection, ThemeMode, UserAccount } from '../types/invoice';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  user: UserAccount;
  businessProfile: BusinessProfile;
  themeMode: ThemeMode;
  onToggleTheme: (mode: ThemeMode) => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  user,
  businessProfile,
  themeMode,
  onToggleTheme,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) => {
  const mainItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'services', label: 'Services', icon: Layers },
  ];

  const otherItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'help', label: 'Help & Support', icon: HelpCircle },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const isSectionActive = (id: NavSection) => {
    if (id === 'invoices' && activeSection === 'create-invoice') return true;
    return activeSection === id;
  };

  const handleNavClick = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="h-full w-64 bg-[#0A0A0F] text-slate-300 flex flex-col justify-between select-none border-r border-white/10">
      <div>
        {/* Brand Wordmark */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <BrandMark size={28} />
            <span className="font-display text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
              Vocal For Local
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Primary Sidebar" className="px-3.5 py-5 space-y-7">
          <div>
            <p className="px-3 mb-2 text-[11px] font-medium tracking-wider text-slate-500">
              Main
            </p>
            <ul className="space-y-1">
              {mainItems.map((item) => {
                const Icon = item.icon;
                const active = isSectionActive(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-medium ui-transition whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="px-3 mb-2 text-[11px] font-medium tracking-wider text-slate-500">
              Workspace
            </p>
            <ul className="space-y-1">
              {otherItems.map((item) => {
                const Icon = item.icon;
                const active = isSectionActive(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-medium ui-transition whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-violet-600 text-white'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </div>

      {/* Bottom Theme Toggle & Account Card */}
      <div className="p-3.5 border-t border-white/10 space-y-3">
        <div className="grid grid-cols-2 p-1 rounded-lg bg-white/[0.05]">
          <button
            type="button"
            onClick={() => onToggleTheme('light')}
            className={`h-8 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 ui-transition cursor-pointer ${
              themeMode === 'light'
                ? 'bg-white text-slate-900'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Light</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleTheme('dark')}
            className={`h-8 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 ui-transition cursor-pointer ${
              themeMode === 'dark'
                ? 'bg-violet-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark</span>
          </button>
        </div>

        <div className="px-2.5 py-2 rounded-lg bg-white/[0.04] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-white truncate">
              {businessProfile.businessName || user.fullName}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign Out"
            aria-label="Sign Out"
            className="p-2 rounded-md text-slate-400 hover:text-white hover:bg-white/10 ui-transition shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
