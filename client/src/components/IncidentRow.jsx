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
    <div className="flex flex-col gap-4 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={incident.severity} showDot={false} />
          <StatusBadge value={incident.status} />
          {linkedService && (
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              <Server className="h-3 w-3 text-slate-500" />
              {linkedService.name}
              {linkedService.environment && (
                <span className="text-slate-400">
                  · {linkedService.environment}
                </span>
              )}
            </span>
          )}
        </div>

        <h4 className="text-sm font-semibold text-slate-900">
          {incident.title}
        </h4>

        {incident.description && (
          <p className="text-xs leading-relaxed text-slate-600">
            {incident.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 font-mono text-[11px] text-slate-500">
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
              className="text-emerald-700"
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
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:opacity-60"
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
