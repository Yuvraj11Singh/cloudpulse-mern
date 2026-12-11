import { Activity, AlertTriangle, Loader2, Plus, RefreshCw } from 'lucide-react';

function deriveSystemSummary(services, backendError) {
  if (backendError) {
    return {
      label: 'API Unreachable',
      badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30 ring-1 ring-rose-400/20',
      dotClass: 'bg-rose-400',
    };
  }
  if (services.length === 0) {
    return {
      label: 'No Services Registered',
      badgeClass: 'bg-white/10 text-slate-300 border-white/15 ring-1 ring-white/10',
      dotClass: 'bg-slate-400',
    };
  }
  if (services.some((svc) => svc.status === 'Outage')) {
    return {
      label: 'Active Service Outage',
      badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30 ring-1 ring-rose-400/20',
      dotClass: 'bg-rose-400 animate-pulse',
    };
  }
  if (services.some((svc) => svc.status === 'Degraded')) {
    return {
      label: 'Partial Degradation',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30 ring-1 ring-amber-400/20',
      dotClass: 'bg-amber-400',
    };
  }
  return {
    label: 'All Systems Operational',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 ring-1 ring-emerald-400/20',
    dotClass: 'bg-emerald-400',
  };
}

export function Navbar({
  services,
  backendError,
  refreshing,
  pingingAll,
  autoSync,
  onAutoSyncChange,
  onRefresh,
  onPingAll,
  onOpenAddService,
  onOpenReportIncident,
}) {
  const summary = deriveSystemSummary(services, backendError);
  const id = 'auto-sync-toggle';

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#182232]/85 text-slate-200 shadow-soft backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15 ring-1 ring-emerald-300/25">
            <Activity className="h-5 w-5 text-emerald-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-lg font-bold tracking-tight text-white">
                CloudPulse
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors duration-200 ${summary.badgeClass}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${summary.dotClass}`} />
                {summary.label}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Microservice Uptime &amp; Incident Observability Console
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-slate-200 transition duration-200 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={onPingAll}
            disabled={pingingAll || refreshing || services.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-400/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition duration-200 hover:bg-emerald-400/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pingingAll ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Pinging…
              </>
            ) : (
              <>
                <Activity className="h-3.5 w-3.5" />
                Ping All Services
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenReportIncident}
            disabled={services.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-400/15 px-3 py-2 text-xs font-semibold text-rose-200 transition duration-200 hover:bg-rose-400/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Report Incident
          </button>

          <button
            type="button"
            onClick={onOpenAddService}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400/90 px-3.5 py-2 text-xs font-semibold text-emerald-950 shadow-soft transition duration-200 hover:bg-emerald-300"
          >
            <Plus className="h-3.5 w-3.5" />
            Register Service
          </button>

          <div className="flex items-center gap-2.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${autoSync ? 'bg-emerald-300 animate-pulse' : 'bg-slate-500'}`}
            />
            <button
              type="button"
              role="switch"
              aria-checked={autoSync}
              aria-label="Auto-sync every 15 seconds"
              id={id}
              onClick={() => onAutoSyncChange(!autoSync)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/60 ${
                autoSync ? 'bg-emerald-400/80' : 'bg-slate-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-soft transition-transform duration-200 ${
                  autoSync ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </button>
            <label htmlFor={id} className="cursor-pointer text-[11px] font-medium text-slate-300">
              Auto-sync 15s
            </label>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;