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
    [service._id, service.status],
  );

  const latencyColor =
    service.latencyMs >= 1000
      ? 'text-rose-500'
      : service.latencyMs >= 250
        ? 'text-amber-600'
        : 'text-emerald-600';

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
    // Ignore key events originating from inner controls (links/buttons).
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    onSelect?.(service);
  };

  const segmentClass =
    service.status === 'Operational'
      ? 'bg-emerald-400/80'
      : service.status === 'Degraded'
        ? 'bg-amber-400/80'
        : 'bg-rose-400/80';
  const heartbeatBars = heartbeatSegments.map((seg) => (
    <div
      key={seg.key}
      title={seg.healthy ? 'Healthy' : 'Missed check'}
      className={`h-1.5 flex-1 rounded-full transition duration-300 ${
        seg.healthy ? segmentClass : 'bg-rose-200/70'
      }`}
    />
  ));
  const uptimePct = calcUptimePct(heartbeatSegments);

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`View details for ${service.name}`}
      onClick={() => onSelect?.(service)}
      onKeyDown={handleCardKeyDown}
      className="group flex cursor-pointer flex-col justify-between rounded-xl border border-slate-200/70 bg-white/85 p-5 shadow-soft backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-slate-300/70 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/40 sm:p-6"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={service.environment} showDot={false} />
              <StatusBadge value={service.status} />
            </div>
            <h3 className="font-display mt-3 truncate text-base font-bold tracking-tight text-slate-800">
              {service.name}
            </h3>
          </div>
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex shrink-0 items-center gap-0.5 rounded-full border border-slate-200/70 bg-white/70 px-2 py-1 text-[10px] font-semibold text-slate-400 opacity-0 shadow-soft backdrop-blur-md transition duration-200 group-hover:opacity-100"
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

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-slate-200/50 bg-slate-50/60 p-3.5">
          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Latency
            </span>
            <span
              className={`mt-0.5 block font-mono text-sm font-semibold tabular-nums ${latencyColor}`}
            >
              {service.latencyMs ?? 0} ms
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Last Checked
            </span>
            <span
              title={formatTimestamp(service.lastCheckedAt)}
              className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs font-medium text-slate-700"
            >
              <Clock className="h-3 w-3 text-slate-400" />
              {formatRelativeTime(service.lastCheckedAt)}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100/50 pt-3.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPing(service._id);
          }}
          disabled={isPinging || isDeleting}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300/70 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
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

        <div className="flex items-center gap-2">
          {confirmingDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleConfirmDelete();
                }}
                disabled={isDeleting}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-500/80 px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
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
                className="rounded-lg border border-slate-200/70 px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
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
              className="inline-flex items-center justify-center rounded-lg border border-slate-300/70 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          {/* 24-segment uptime heartbeat bar */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex flex-1 items-center gap-[3px]" role="img" aria-label={`${uptimePct}% uptime over last 24 checks`}>
              {heartbeatBars}
            </div>
            <span className="font-mono text-[10px] tabular-nums text-slate-400">
              {uptimePct}%
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

export default ServiceCard;