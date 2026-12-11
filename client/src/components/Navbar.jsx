import { Activity, AlertTriangle, Plus, RefreshCw } from 'lucide-react';

function deriveSystemSummary(services, backendError) {
  if (backendError) {
    return {
      label: 'API Unreachable',
      badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40 ring-1 ring-rose-500/20',
      dotClass: 'bg-rose-400',
    };
  }
  if (services.length === 0) {
    return {
      label: 'No Services Registered',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200/70 ring-1 ring-slate-200/70',
      dotClass: 'bg-slate-400',
    };
  }
  if (services.some((svc) => svc.status === 'Outage')) {
    return {
      label: 'Active Service Outage',
      badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40 ring-1 ring-rose-500/20',
      dotClass: 'bg-rose-400 animate-pulse',
    };
  }
  if (services.some((svc) => svc.status === 'Degraded')) {
    return {
      label: 'Partial Degradation',
      badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40 ring-1 ring-amber-500/20',
      dotClass: 'bg-amber-400',
    };
  }
  return {
    label: 'All Systems Operational',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 ring-1 ring-emerald-500/20',
    dotClass: 'bg-emerald-400',
  };
}

export function Navbar({
  services,
  backendError,
  refreshing,
  onRefresh,
  onOpenAddService,
  onOpenReportIncident,
}) {
  const summary = deriveSystemSummary(services, backendError);
  const [isAutoSync, setIsAutoSync] = true; // live-polling toggle

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[rgba(24,34,50,0.85)] backdrop-blur-md text-white shadow-soft">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-500/30">
            <Activity className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-bold tracking-tight text-white">
                CloudPulse
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${summary.badgeClass}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${summary.dotClass}`} />
                {summary.label}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Microservice Uptime &amp; Incident Observability Console
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={onOpenReportIncident}
            disabled={services.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            + Report Incident
          </button>

          <button
            type="button"
            onClick={onOpenAddService}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-soft transition hover:bg-emerald-400"
          >
            <Plus className="h-3.5 w-3.5" />
            + Register Service
          </button>

          {/* Live-polling indicator toggle */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-1.5">
            <input
              type="checkbox"
              id="auto-sync"
              defaultChecked={true}
              className="rounded h-4 w-4 text-emerald-500 bg-slate-700 border-slate-600 focus:ring-emerald-500"
              onChange={() => setIsAutoSync((p) => !p)}
              aria-label="Auto-sync toggle"
            />
            <label htmlFor="auto-sync" className="text-[11px] font-medium text-slate-300">
              Auto-sync 15s
            </label>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
