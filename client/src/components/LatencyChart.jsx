import { Gauge } from 'lucide-react';
import StatusBadge from './StatusBadge';

const WARN_THRESHOLD_MS = 200;
const CRIT_THRESHOLD_MS = 500;

export function LatencyChart({ services = [], loading, onSelectService }) {
  const sortedServices = [...services].sort(
    (a, b) => (Number(a.latencyMs) || 0) - (Number(b.latencyMs) || 0)
  );

  const maxLatency = Math.max(
    650,
    ...sortedServices.map((svc) => Number(svc.latencyMs) || 0)
  );

  const warnPct = Math.min(95, (WARN_THRESHOLD_MS / maxLatency) * 100);
  const critPct = Math.min(98, (CRIT_THRESHOLD_MS / maxLatency) * 100);

  return (
    <section
      aria-labelledby="latency-chart-heading"
      className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-soft"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
            <Gauge className="h-4 w-4" />
          </div>
          <div>
            <h3
              id="latency-chart-heading"
              className="font-display text-sm font-bold tracking-tight text-slate-800"
            >
              Endpoint Latency &amp; SLA Comparison
            </h3>
            <p className="text-[11px] text-slate-500">
              Sorted fastest to slowest against 200ms warning &amp; 500ms critical SLA thresholds
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-0.5 bg-amber-500" />
            200ms Warn
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-0.5 bg-rose-500" />
            500ms Crit
          </span>
        </div>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2.5">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="h-7 animate-pulse rounded bg-slate-100" />
          ))}
        </div>
      ) : sortedServices.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          Register services to compare endpoint response latency against SLA targets.
        </p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {sortedServices.map((svc) => {
            const latency = Number(svc.latencyMs) || 0;
            const widthPct = Math.max(2, Math.min(100, (latency / maxLatency) * 100));
            const barColor =
              latency >= CRIT_THRESHOLD_MS || svc.status === 'Outage'
                ? 'bg-rose-500'
                : latency >= WARN_THRESHOLD_MS || svc.status === 'Degraded'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
            const textColor =
              latency >= CRIT_THRESHOLD_MS || svc.status === 'Outage'
                ? 'text-rose-600'
                : latency >= WARN_THRESHOLD_MS || svc.status === 'Degraded'
                  ? 'text-amber-600'
                  : 'text-emerald-700';

            return (
              <button
                key={svc._id}
                type="button"
                onClick={() => onSelectService?.(svc)}
                className="group grid w-full grid-cols-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-50/90 sm:grid-cols-[220px_1fr_76px]"
              >
                <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start">
                  <span className="truncate text-xs font-semibold text-slate-700 group-hover:text-slate-900">
                    {svc.name}
                  </span>
                  <StatusBadge
                    value={svc.environment}
                    showDot={false}
                    className="shrink-0 px-2 py-0 text-[10px]"
                  />
                </div>

                <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${widthPct}%` }}
                  />
                  {/* 200ms warning SLA marker */}
                  <span
                    aria-hidden="true"
                    title="200ms Warning Threshold"
                    style={{ left: `${warnPct}%` }}
                    className="absolute bottom-0 top-0 w-px border-l border-dashed border-amber-500/80"
                  />
                  {/* 500ms critical SLA marker */}
                  <span
                    aria-hidden="true"
                    title="500ms Critical Threshold"
                    style={{ left: `${critPct}%` }}
                    className="absolute bottom-0 top-0 w-px border-l border-dashed border-rose-500/80"
                  />
                </div>

                <span
                  className={`text-right font-mono text-xs font-bold tabular-nums ${textColor}`}
                >
                  {latency} ms
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default LatencyChart;
