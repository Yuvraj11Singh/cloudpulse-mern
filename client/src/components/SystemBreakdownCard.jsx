import { ArrowRight, Layers, ShieldAlert } from 'lucide-react';

export function SystemBreakdownCard({
  services = [],
  incidents = [],
  loading,
  onNavigateTab,
}) {
  const totalServices = services.length;
  const operational = services.filter((s) => s.status === 'Operational').length;
  const degraded = services.filter((s) => s.status === 'Degraded').length;
  const outage = services.filter((s) => s.status === 'Outage').length;

  const pct = (count) =>
    totalServices > 0 ? Math.round((count / totalServices) * 100) : 0;

  const envCounts = {
    Production: services.filter((s) => s.environment === 'Production').length,
    Staging: services.filter((s) => s.environment === 'Staging').length,
    Development: services.filter((s) => s.environment === 'Development').length,
  };

  const openIncidents = incidents.filter((i) => i.status !== 'Resolved');
  const resolvedIncidents = incidents.length - openIncidents.length;

  const severityCounts = [
    { label: 'Critical', count: openIncidents.filter((i) => i.severity === 'Critical').length, dot: 'bg-rose-600' },
    { label: 'High', count: openIncidents.filter((i) => i.severity === 'High').length, dot: 'bg-orange-500' },
    { label: 'Medium', count: openIncidents.filter((i) => i.severity === 'Medium').length, dot: 'bg-amber-500' },
    { label: 'Low', count: openIncidents.filter((i) => i.severity === 'Low').length, dot: 'bg-sky-500' },
  ];

  return (
    <section
      aria-labelledby="system-breakdown-heading"
      className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-soft"
    >
      <div>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="system-breakdown-heading"
                className="font-display text-sm font-bold tracking-tight text-slate-900"
              >
                System Health &amp; Incident Breakdown
              </h3>
              <p className="text-[11px] text-slate-500">
                Fleet availability by environment and active incident severity
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="mt-4 space-y-3">
            <div className="h-6 animate-pulse rounded bg-slate-100" />
            <div className="h-16 animate-pulse rounded bg-slate-100" />
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {/* Service Fleet Distribution */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  Service Fleet Health
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-500">
                  {totalServices} services
                </span>
              </div>

              <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                {operational > 0 && (
                  <div
                    title={`Operational: ${operational}`}
                    style={{ width: `${pct(operational)}%` }}
                    className="bg-emerald-500 transition-all duration-300"
                  />
                )}
                {degraded > 0 && (
                  <div
                    title={`Degraded: ${degraded}`}
                    style={{ width: `${pct(degraded)}%` }}
                    className="bg-amber-400 transition-all duration-300"
                  />
                )}
                {outage > 0 && (
                  <div
                    title={`Outage: ${outage}`}
                    style={{ width: `${pct(outage)}%` }}
                    className="bg-rose-500 transition-all duration-300"
                  />
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Operational
                  </span>
                  <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-slate-900">
                    {operational}
                  </span>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    Degraded
                  </span>
                  <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-slate-900">
                    {degraded}
                  </span>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Outage
                  </span>
                  <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-slate-900">
                    {outage}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                {Object.entries(envCounts).map(([env, count]) => (
                  <span
                    key={env}
                    className="rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono tabular-nums"
                  >
                    {env}: <strong className="text-slate-800">{count}</strong>
                  </span>
                ))}
              </div>
            </div>

            {/* Active Incident Severity Breakdown */}
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
                  Open Incident Severity
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-500">
                  {openIncidents.length} open · {resolvedIncidents} resolved
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {severityCounts.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2"
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                      <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                      {item.label}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <button
          type="button"
          onClick={() => onNavigateTab?.('services')}
          className="inline-flex items-center gap-1 font-semibold text-slate-600 transition hover:text-slate-900"
        >
          Manage Services
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab?.('incidents')}
          className="inline-flex items-center gap-1 font-semibold text-slate-600 transition hover:text-slate-900"
        >
          View Incident Board
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}

export default SystemBreakdownCard;
