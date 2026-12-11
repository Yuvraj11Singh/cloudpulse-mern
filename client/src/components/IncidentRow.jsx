import { Clock, Loader2, Server, Sparkles } from 'lucide-react';
import StatusBadge from './StatusBadge';
import PostMortemCard from './PostMortemCard';
import { formatRelativeTime, formatTimestamp } from '../utils/formatters';

const INCIDENT_STATUS_OPTIONS = [
  'Investigating',
  'Identified',
  'Monitoring',
  'Resolved',
];

const SEVERITY_BORDER_MAP = {
  Critical: 'border-l-rose-600',
  High: 'border-l-orange-500',
  Medium: 'border-l-amber-500',
  Low: 'border-l-sky-500',
};

export function IncidentRow({
  incident,
  isUpdating,
  isRemediating,
  onStatusChange,
  onAutoHeal,
  onSelectService,
}) {
  const linkedService =
    incident.serviceId && typeof incident.serviceId === 'object'
      ? incident.serviceId
      : null;

  const isOpen = incident.status !== 'Resolved';
  const severityBorder =
    SEVERITY_BORDER_MAP[incident.severity] || 'border-l-slate-300';

  return (
    <div
      className={`border-l-4 ${severityBorder} flex flex-col gap-4 px-5 py-4 transition duration-200 hover:bg-white/75 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:py-5`}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={incident.severity} showDot={false} />
          <StatusBadge value={incident.status} />
          {linkedService && (
            <button
              type="button"
              onClick={() => onSelectService?.(linkedService)}
              className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
            >
              <Server className="h-3 w-3 text-slate-400" />
              {linkedService.name}
              {linkedService.environment && (
                <span className="text-slate-400">
                  · {linkedService.environment}
                </span>
              )}
            </button>
          )}
        </div>

        <h4 className="text-sm font-semibold text-slate-800">
          {incident.title}
        </h4>

        {incident.description && (
          <p className="text-xs leading-relaxed text-slate-500">
            {incident.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 font-mono text-[11px] tabular-nums text-slate-400">
          <span
            className="inline-flex items-center gap-1"
            title={formatTimestamp(incident.createdAt)}
          >
            <Clock className="h-3 w-3 text-slate-400" />
            Opened {formatRelativeTime(incident.createdAt)} (
            {formatTimestamp(incident.createdAt)})
          </span>
          {incident.resolvedAt && (
            <span
              className="text-emerald-600"
              title={formatTimestamp(incident.resolvedAt)}
            >
              Resolved {formatTimestamp(incident.resolvedAt)}
            </span>
          )}
        </div>

        {incident.status === 'Resolved' && incident.postMortem && (
          <PostMortemCard postMortem={incident.postMortem} />
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pt-0.5">
        {isOpen && onAutoHeal && (
          <button
            type="button"
            onClick={() => onAutoHeal(incident._id)}
            disabled={isRemediating || isUpdating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-soft transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRemediating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                Healing...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                AI Auto-Heal
              </>
            )}
          </button>
        )}

        <label
          htmlFor={`incident-status-${incident._id}`}
          className="sr-only"
        >
          Update incident status
        </label>
        <div className="relative flex items-center">
          {isUpdating && (
            <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-slate-500" />
          )}
          <select
            id={`incident-status-${incident._id}`}
            value={incident.status}
            disabled={isUpdating || isRemediating}
            onChange={(e) => onStatusChange(incident._id, e.target.value)}
            className="rounded-lg border border-slate-200/70 bg-white/85 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-soft backdrop-blur-md transition duration-200 hover:border-slate-300 hover:text-slate-800 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {INCIDENT_STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default IncidentRow;
