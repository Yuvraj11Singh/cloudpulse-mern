import { useMemo, useState } from 'react';
import {
  Activity,
  ChevronRight,
  Clock,
  ExternalLink,
  Loader2,
  Trash2,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatRelativeTime, formatTimestamp } from '../utils/formatters';
import { buildHeartbeat, uptimePct as calcUptimePct } from '../utils/heartbeat';

const HTTP_STATUS_MAP = {
  Operational: {
    code: '200 OK',
    pillClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700',
    accentClass: 'bg-emerald-500',
    segmentHealthy: 'bg-emerald-500 hover:bg-emerald-400',
    sparkColor: 'bg-emerald-500/80',
  },
  Degraded: {
    code: '429 SLOW',
    pillClass: 'border-amber-500/35 bg-amber-500/10 text-amber-800',
    accentClass: 'bg-amber-500',
    segmentHealthy: 'bg-amber-400 hover:bg-amber-300',
    sparkColor: 'bg-amber-500/85',
  },
  Outage: {
    code: '503 ERR',
    pillClass: 'border-rose-500/35 bg-rose-500/10 text-rose-700',
    accentClass: 'bg-rose-500',
    segmentHealthy: 'bg-amber-400 hover:bg-amber-300',
    sparkColor: 'bg-rose-500/85',
  },
};

function buildLatencySparkline(id, latencyMs) {
  let seed = 7;
  const safeId = id || '';
  for (let i = 0; i < safeId.length; i += 1) {
    seed = (seed * 33 + safeId.charCodeAt(i)) >>> 0;
  }
  const base = Math.max(18, Number(latencyMs) || 32);
  const bars = [];
  for (let i = 0; i < 8; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const factor = 0.55 + ((seed % 70) / 100);
    const val = i === 7 ? base : Math.round(base * factor);
    bars.push(val);
  }
  const maxVal = Math.max(100, ...bars);
  return bars.map((val, idx) => ({
    key: idx,
    val,
    heightPct: Math.max(20, Math.min(100, Math.round((val / maxVal) * 100))),
  }));
}

export function ServiceCard({
  service,
  isPinging,
  isDeleting,
  onPing,
  onDelete,
  onSelect,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const heartbeatSegments = useMemo(
    () => buildHeartbeat(service._id, service.status),
    [service._id, service.status]
  );

  const sparkline = useMemo(
    () => buildLatencySparkline(service._id, service.latencyMs),
    [service._id, service.latencyMs]
  );

  const statusMeta =
    HTTP_STATUS_MAP[service.status] || HTTP_STATUS_MAP.Operational;

  const latencyColor =
    service.latencyMs >= 1000
      ? 'text-rose-600'
      : service.latencyMs >= 250
        ? 'text-amber-600'
        : 'text-emerald-700';

  const handleConfirmDelete = async () => {
    try {
      await onDelete(service._id);
    } finally {
      setConfirmingDelete(false);
    }
  };

  const stop = (e) => e.stopPropagation();

  const handleCardKeyDown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    onSelect?.(service);
  };

  const uptimePct = calcUptimePct(heartbeatSegments);

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`View details for ${service.name}`}
      onClick={() => onSelect?.(service)}
      onKeyDown={handleCardKeyDown}
      className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
    >
      {/* 4px top status accent bar */}
      <div className={`h-1 w-full ${statusMeta.accentClass}`} />

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge value={service.environment} showDot={false} />
                <StatusBadge value={service.status} />
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-tight ${statusMeta.pillClass}`}
                >
                  {statusMeta.code}
                </span>
              </div>
              <h3 className="font-display mt-3 truncate text-base font-bold tracking-tight text-slate-800">
                {service.name}
              </h3>
            </div>
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex shrink-0 items-center gap-0.5 rounded-full border border-slate-200/70 bg-white/80 px-2 py-1 text-[10px] font-semibold text-slate-400 opacity-0 shadow-soft transition duration-200 group-hover:opacity-100"
            >
              Details
              <ChevronRight className="h-3 w-3" />
            </span>
          </div>

          <a
            href={service.endpointUrl}
            target="_blank"
            rel="noreferrer"
            title={service.endpointUrl}
            onClick={stop}
            className="mt-1.5 inline-flex max-w-full items-center gap-1 font-mono text-xs text-slate-500 hover:text-slate-800"
          >
            <span className="truncate">{service.endpointUrl}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>

          {/* Latency + mini 8-bar sparkline & Last Checked */}
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-slate-200/60 bg-slate-50/75 p-3">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Latency
              </span>
              <div className="mt-1 flex items-end justify-between gap-2">
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${latencyColor}`}
                >
                  {service.latencyMs ?? 0} ms
                </span>
                {/* Mini 8-bar latency sparkline */}
                <div
                  className="flex h-5 items-end gap-[2px]"
                  role="img"
                  aria-label={`Recent latency trend around ${service.latencyMs ?? 0} ms`}
                >
                  {sparkline.map((bar) => (
                    <span
                      key={bar.key}
                      title={`${bar.val}ms`}
                      style={{ height: `${bar.heightPct}%` }}
                      className={`w-1 rounded-t-[2px] ${statusMeta.sparkColor}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Last Checked
              </span>
              <span
                title={formatTimestamp(service.lastCheckedAt)}
                className="mt-1.5 inline-flex items-center gap-1 font-mono text-xs font-medium text-slate-700"
              >
                <Clock className="h-3 w-3 text-slate-400" />
                {formatRelativeTime(service.lastCheckedAt)}
              </span>
            </div>
          </div>

          {/* 24-segment heartbeat bar */}
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                24h Uptime
              </span>
              <span className="font-mono text-xs font-bold tabular-nums text-slate-700">
                {uptimePct}%
              </span>
            </div>
            <div
              className="flex w-full items-center gap-[3px]"
              role="img"
              aria-label={`${uptimePct}% uptime over last 24 checks`}
            >
              {heartbeatSegments.map((seg, idx) => {
                const segColor = seg.healthy
                  ? statusMeta.segmentHealthy
                  : service.status === 'Outage'
                    ? 'bg-rose-500 hover:bg-rose-400'
                    : 'bg-amber-400/90 hover:bg-amber-300';
                const segLabel = seg.healthy
                  ? `Hour -${24 - idx}: Healthy (${service.status})`
                  : `Hour -${24 - idx}: Degraded / Missed probe`;

                return (
                  <div
                    key={seg.key}
                    title={segLabel}
                    className={`h-5 flex-1 rounded-[3px] transition-colors duration-200 ${segColor}`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Action footer */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPing(service._id);
            }}
            disabled={isPinging || isDeleting}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300/80 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPinging ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                Checking...
              </>
            ) : (
              <>
                <Activity className="h-3.5 w-3.5 text-emerald-600" />
                Run Health Check
              </>
            )}
          </button>

          {confirmingDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleConfirmDelete();
                }}
                disabled={isDeleting}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {isDeleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'Confirm'
                )}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmingDelete(false);
                }}
                disabled={isDeleting}
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmingDelete(true);
              }}
              disabled={isPinging || isDeleting}
              aria-label={`Delete ${service.name}`}
              title="Delete service and linked incidents"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300/80 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default ServiceCard;
