import {
  Activity,
  AlertTriangle,
  Loader2,
  Menu,
  Plus,
  RefreshCw,
} from 'lucide-react';
import SearchInput from './SearchInput';
import AgentNotifications from './AgentNotifications';

const TAB_META = {
  overview: {
    title: 'Overview',
    subtitle: 'Executive health summary, SLA latency, and active SRE status',
  },
  services: {
    title: 'Services',
    subtitle: 'Monitored microservices, 24h heartbeats, and live probes',
  },
  incidents: {
    title: 'Incidents',
    subtitle: 'Active disruptions, AI auto-heal, and automated post-mortems',
  },
  agent: {
    title: 'AI SRE Agent',
    subtitle: 'Autonomous triage, autopilot sweeps, and 4-step runbook traces',
  },
};

export function TopHeader({
  activeTab,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  servicesCount,
  refreshing,
  pingingAll,
  onRefresh,
  onPingAll,
  agentActivities = [],
  unreadActivitiesCount = 0,
  onMarkAllActivitiesRead,
  onOpenReportIncident,
  onOpenAddService,
}) {
  const meta = TAB_META[activeTab] || TAB_META.overview;

  return (
    <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex min-h-[3.5rem] max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              {meta.title}
            </h1>
            <p className="hidden truncate text-[11px] text-slate-500 sm:block">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={searchQuery}
            onSearch={onSearchChange}
            onClear={() => onSearchChange('')}
            placeholder="Search services, incidents..."
            className="w-44 sm:w-56"
          />

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            title="Refresh telemetry"
            aria-label="Refresh telemetry"
            className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onPingAll}
            disabled={pingingAll || refreshing || servicesCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pingingAll ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                <span className="hidden sm:inline">Pinging…</span>
              </>
            ) : (
              <>
                <Activity className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden md:inline">Ping All Services</span>
                <span className="md:hidden">Ping All</span>
              </>
            )}
          </button>

          <AgentNotifications
            activities={agentActivities}
            unreadCount={unreadActivitiesCount}
            onMarkAllRead={onMarkAllActivitiesRead}
          />

          <button
            type="button"
            onClick={onOpenReportIncident}
            disabled={servicesCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100/80 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">+ Report Incident</span>
            <span className="sm:hidden">Incident</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddService}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">+ Register Service</span>
            <span className="sm:hidden">Service</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default TopHeader;
