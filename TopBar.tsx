import type { AppTab, FirebaseUserSummary, StaffRole } from '../types/vc360.ts';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  liveOrderCount: number;
  cartCount: number;
  staffRole: StaffRole | null;
  firebaseUser: FirebaseUserSummary | null;
  onGoogleAuthClick: () => void;
  onAuthAction: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  liveOrderCount,
  cartCount,
  staffRole,
  firebaseUser,
  onGoogleAuthClick,
  onAuthAction,
}: TopBarProps) {
  const navItems: Array<{ id: AppTab; label: string }> = [
    { id: 'order', label: cartCount > 0 ? `Menu (${cartCount})` : 'Menu' },
    { id: 'birthday', label: 'Birthday Store' },
    { id: 'admin', label: 'Admin Portal' },
    {
      id: 'tv',
      label: liveOrderCount > 0 ? `Kitchen TV (${liveOrderCount})` : 'Kitchen TV',
    },
    { id: 'business', label: 'Business Hub' },
    { id: 'security', label: 'Security Audit' },
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-amber-500/20 dark:bg-[#090e1c]/95">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <a
          href="#menu"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('order');
          }}
          className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-amber-400"
        >
          Vansh Cuisine 360
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden items-center gap-5 lg:flex"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500 ${
                  isActive
                    ? 'border-amber-600 text-slate-950 dark:border-amber-400 dark:text-amber-300'
                    : 'border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onGoogleAuthClick}
            className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#121a35] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {firebaseUser
              ? `Account: ${firebaseUser.displayName.split(' ')[0]}`
              : 'Guest Sign In'}
          </button>

          <button
            type="button"
            onClick={onAuthAction}
            className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            {staffRole ? `Sign Out (${staffRole === 'admin' ? 'Admin' : 'Kitchen'})` : 'Staff Sign In'}
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile sections"
        className="no-scrollbar flex items-center gap-4 overflow-x-auto border-t border-slate-200 px-4 py-2 lg:hidden dark:border-slate-800"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[36px] shrink-0 whitespace-nowrap border-b-2 px-1 py-1 text-xs font-semibold transition-colors ${
                isActive
                  ? 'border-amber-600 text-slate-950 dark:border-amber-400 dark:text-amber-300'
                  : 'border-transparent text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
