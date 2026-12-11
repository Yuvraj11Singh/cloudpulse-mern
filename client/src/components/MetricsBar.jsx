import { AlertCircle, CheckCircle2, Gauge, Server } from 'lucide-react';

export function MetricsBar({ services, incidents, loading }) {
  const totalServices = services.length;
  const operationalCount = services.filter((s) => s.status === 'Operational').length;
  const activeIncidents = incidents.filter((inc) => inc.status !== 'Resolved').length;

  const uptimePct =
    totalServices > 0
      ? `${((operationalCount / totalServices) * 100).toFixed(1)}%`
      : '—';

  const avgLatency =
    totalServices > 0
      ? Math.round(
          services.reduce((sum, svc) => sum + (Number(svc.latencyMs) || 0), 0) /
            totalServices
        )
      : null;

  const cards = [
    {
      label: 'Total Services',
      value: loading ? '—' : String(totalServices),
      subtext: loading
        ? 'Loading telemetry...'
        : `${operationalCount} of ${totalServices} operational`,
      icon: Server,
      iconClass: 'text-slate-600 bg-slate-50/50 rounded-lg',
      valueClass: 'text-slate-800',
    },
    {
      label: 'Active Incidents',
      value: loading ? '—' : String(activeIncidents),
      subtext: loading
        ? 'Checking incident queue...'
        : activeIncidents === 0
          ? 'No active disruptions'
          : `${incidents.length} total logged`,
      icon: AlertCircle,
      iconClass:
        activeIncidents > 0
          ? 'text-rose-500 bg-rose-50/20 rounded-lg'
          : 'text-emerald-500 bg-emerald-50/20 rounded-lg',
      valueClass: activeIncidents > 0 ? 'text-rose-500' : 'text-slate-800',
    },
    {
      label: 'System Uptime',
      value: loading ? '—' : uptimePct,
      subtext: loading
        ? 'Computing availability...'
        : `${operationalCount} healthy endpoints`,
      icon: CheckCircle2,
      iconClass: 'text-emerald-500 bg-emerald-50/20 rounded-lg',
      valueClass: 'text-emerald-600',
    },
    {
      label: 'Average Latency',
      value: loading ? '—' : avgLatency !== null ? `${avgLatency} ms` : '—',
      subtext: loading
        ? 'Measuring round-trip...'
        : 'Mean response across endpoints',
      icon: Gauge,
      iconClass: 'text-indigo-500 bg-indigo-50/20 rounded-lg',
      valueClass: 'text-slate-800',
    },
  ];

  return (
    <section
      aria-label="System Overview Metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200/50 bg-white/80 backdrop-blur-md p-4 shadow-soft transition hover:border-slate-300/70"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {card.label}
                </p>
                <p
                  className={`mt-2 font-mono text-xl font-bold tabular-nums tracking-tight ${card.valueClass}`}
                >
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{card.subtext}</p>
              </div>
              <div className={`rounded-lg p-2 ${card.iconClass}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default MetricsBar;