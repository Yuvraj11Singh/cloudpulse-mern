import { Clock, Loader2, Server } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatRelativeTime, formatTimestamp } from '../utils/formatters';

const INCIDENT_STATUS_OPTIONS = [
  'Investigating',
  'Identified',
  'Monitoring',
  'Resolved',
];

export function IncidentRow({ incident, isUpdating, onStatusChange }) {
  const linkedService =
    incident.serviceId && typeof incident.serviceId === 'object'
      ? incident.serviceId
      : null;

  return (
    <div className="flex flex-col gap-4 px-5 py-4 transition duration-200 hover:bg-white/70 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:py-5">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={incident.severity} showDot={false} />
          <StatusBadge value={incident.status} />
          {linkedService && (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/70 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-100">
              <Server className="h-3 w-3 text-slate-400" />
              {linkedService.name}
              {linkedService.environment && (
                <span className="text-slate-400">
                  · {linkedService.environment}
                </span>
              )}
            </span>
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
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:pt-0.5">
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
            disabled={isUpdating}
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
