import React from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Users,
  Grid2x2,
  ClipboardList,
  ReceiptText,
  BarChart3,
  Settings,
  X,
  LogOut,
} from 'lucide-react';
import { PageId } from '../types/restaurant';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  restaurantName: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  pendingOrdersCount: number;
  userEmail: string;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'food', label: 'Food Management', icon: UtensilsCrossed },
  { id: 'customers', label: 'Customer Management', icon: Users },
  { id: 'tables', label: 'Table Management', icon: Grid2x2 },
  { id: 'orders', label: 'Order Management', icon: ClipboardList },
  { id: 'billing', label: 'Billing', icon: ReceiptText },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  restaurantName,
  mobileOpen,
  onCloseMobile,
  pendingOrdersCount,
  userEmail,
  onLogout,
}) => {
  const handleNavClick = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E6DDD0]">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#E6DDD0] shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D95D24] text-white">
            <UtensilsCrossed className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="font-display text-[15px] font-bold tracking-tight text-[#231F1A] truncate">
            {restaurantName || 'Restaurant DBMS'}
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-md text-[#6B6257] hover:bg-[#F3ECE1] hover:text-[#231F1A]"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#FDF0E8] text-[#B84514]'
                  : 'text-[#574F45] hover:bg-[#F3ECE1] hover:text-[#231F1A]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 ${
                    isActive ? 'text-[#D95D24]' : 'text-[#7C7266]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'orders' && pendingOrdersCount > 0 && (
                <span className="font-mono text-xs font-semibold tabular-nums text-[#D95D24] shrink-0">
                  {pendingOrdersCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account & Logout Footer */}
      <div className="border-t border-[#E6DDD0] p-4 space-y-3">
        <div className="min-w-0">
          <p className="text-[11px] text-[#6B6257]">Signed in as</p>
          <p className="text-xs font-medium text-[#231F1A] truncate" title={userEmail}>
            {userEmail}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onLogout();
          }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#E6DDD0] bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#231F1A] hover:bg-[#FEE2E2] hover:border-[#F5B7B7] hover:text-[#991B1B] transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col no-print">
        {navContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#231F1A]/40 lg:hidden no-print"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transform transition-transform duration-200 ease-out lg:hidden no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-hidden={!mobileOpen}
      >
        {navContent}
      </aside>
    </>
  );
};
