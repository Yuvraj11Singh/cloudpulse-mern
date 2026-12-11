import {
  Activity,
  AlertTriangle,
  Bot,
  Database,
  LayoutDashboard,
  Server,
  X,
} from 'lucide-react';

function deriveSystemSummary(services, backendError) {
  if (backendError) {
    return {
      label: 'API Unreachable',
      pillClass: 'border-rose-200 bg-rose-50 text-rose-700',
      dotClass: 'bg-rose-500',
    };
  }
  if (services.length === 0) {
    return {
      label: 'No Services',
      pillClass: 'border-[#E2E8F0] bg-slate-50 text-slate-600',
      dotClass: 'bg-slate-400',
    };
  }
  if (services.some((svc) => svc.status === 'Outage')) {
    return {
      label: 'Outage',
      pillClass: 'border-rose-200 bg-rose-50 text-rose-700',
      dotClass: 'bg-rose-500 animate-pulse',
    };
  }
  if (services.some((svc) => svc.status === 'Degraded')) {
    return {
      label: 'Degraded',
      pillClass: 'border-amber-200 bg-amber-50 text-amber-800',
      dotClass: 'bg-amber-500',
    };
  }
  return {
    label: 'All Systems Operational',
    pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dotClass: 'bg-emerald-500',
  };
}

export function Sidebar({
  activeTab,
  onSelectTab,
  tourHighlightTab = null,
  services = [],
  incidents = [],
  agentLogs = [],
  autoSync,
  onAutoSyncChange,
  databaseMode,
  backendError,
  mobileOpen,
  onCloseMobile,
}) {
  const summary = deriveSystemSummary(services, backendError);
  const openIncidentsCount = incidents.filter(
    (inc) => inc.status !== 'Resolved'
  ).length;

  const navItems = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      count: null,
    },
    {
      id: 'services',
      label: 'Services',
      icon: Server,
      count: services.length,
    },
    {
      id: 'incidents',
      label: 'Incidents',
      icon: AlertTriangle,
      count: incidents.length,
      alertDot: openIncidentsCount > 0,
    },
    {
      id: 'agent',
      label: 'AI SRE Agent',
      icon: Bot,
      count: agentLogs.length,
    },
  ];

  const dbLabel =
    databaseMode === 'external'
      ? 'Atlas'
      : databaseMode === 'memory'
        ? 'Memory'
        : backendError
          ? 'Offline'
          : 'Connecting';

  const dbDotClass =
    databaseMode === 'external'
      ? 'bg-emerald-500'
      : databaseMode === 'memory'
        ? 'bg-indigo-500'
        : 'bg-slate-400';

  const handleNavClick = (tabId) => {
    onSelectTab(tabId);
    onCloseMobile?.();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      {/* Brand + Health Pill */}
      <div>
        <div className="border-b border-[#E2E8F0] px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
                <Activity className="h-4 w-4" />
              </div>
              <span className="font-display text-base font-bold tracking-tight text-slate-900">
                CloudPulse
              </span>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3">
            <span
              className={`inline-flex w-full items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${summary.pillClass}`}
            >
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${summary.dotClass}`} />
              <span className="truncate">{summary.label}</span>
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Primary navigation" className="space-y-1 px-3 py-4">
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const isSpotlighted = tourHighlightTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition-all duration-500 ${
                  active
                    ? 'bg-slate-900 text-white shadow-soft'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                } ${
                  isSpotlighted
                    ? 'ring-2 ring-emerald-500/50 ring-offset-1'
                    : ''
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>

                {item.count !== null && (
                  <span className="flex items-center gap-1.5">
                    {item.alertDot && !active && (
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    )}
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                        active
                          ? 'bg-white/15 text-slate-100'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.count}
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Status Widget */}
      <div className="border-t border-[#E2E8F0] p-3">
        <div className="space-y-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="sidebar-auto-sync"
              className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-600"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  autoSync ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              Auto-sync 15s
            </label>
            <button
              id="sidebar-auto-sync"
              type="button"
              role="switch"
              aria-checked={autoSync}
              aria-label="Toggle 15s auto-sync"
              onClick={() => onAutoSyncChange(!autoSync)}
              className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
                autoSync ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ${
                  autoSync ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-2 text-[11px]">
            <span className="flex items-center gap-1.5 font-medium text-slate-500">
              <Database className="h-3 w-3 text-slate-400" />
              DB Mode
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-700">
              <span className={`h-1.5 w-1.5 rounded-full ${dbDotClass}`} />
              {dbLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-[#E2E8F0]">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
          />
          <aside className="relative flex h-full w-60 flex-col border-r border-[#E2E8F0] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

export default Sidebar;
