const STATUS_STYLES = {
  // Service statuses — muted, harmonious tones
  Operational: {
    container: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 ring-1 ring-emerald-100',
    dot: 'bg-emerald-500',
  },
  Degraded: {
    container: 'bg-amber-50 text-amber-700 border-amber-200/70 ring-1 ring-amber-100',
    dot: 'bg-amber-500',
  },
  Outage: {
    container: 'bg-rose-50 text-rose-700 border-rose-200/70 ring-1 ring-rose-100',
    dot: 'bg-rose-500',
  },

  // Incident severities — muted variants
  Critical: {
    container: 'bg-rose-50 text-rose-700 border-rose-200/70 ring-1 ring-rose-100',
    dot: 'bg-rose-500',
  },
  High: {
    container: 'bg-orange-50 text-orange-700 border-orange-200/70 ring-1 ring-orange-100',
    dot: 'bg-orange-500',
  },
  Medium: {
    container: 'bg-amber-50 text-amber-700 border-amber-200/70 ring-1 ring-amber-100',
    dot: 'bg-amber-500',
  },
  Low: {
    container: 'bg-sky-50 text-sky-700 border-sky-200/70 ring-1 ring-sky-100',
    dot: 'bg-sky-500',
  },

  // Incident workflow statuses
  Investigating: {
    container: 'bg-rose-50 text-rose-700 border-rose-200/70 ring-1 ring-rose-100',
    dot: 'bg-rose-500',
  },
  Identified: {
    container: 'bg-amber-50 text-amber-700 border-amber-200/70 ring-1 ring-amber-100',
    dot: 'bg-amber-500',
  },
  Monitoring: {
    container: 'bg-sky-50 text-sky-700 border-sky-200/70 ring-1 ring-sky-100',
    dot: 'bg-sky-500',
  },
  Resolved: {
    container: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 ring-1 ring-emerald-100',
    dot: 'bg-emerald-500',
  },

  // Environments — soft slate
  Production: {
    container: 'bg-slate-800/10 text-slate-700 border-slate-200/70 ring-1 ring-slate-100',
    dot: null,
  },
  Staging: {
    container: 'bg-indigo-50 text-indigo-700 border-indigo-200/70 ring-1 ring-indigo-100',
    dot: null,
  },
  Development: {
    container: 'bg-slate-50 text-slate-600 border-slate-200/70 ring-1 ring-slate-100',
    dot: null,
  },
};

const DEFAULT_STYLE = {
  container: 'bg-slate-50 text-slate-600 border-slate-200/70 ring-1 ring-slate-100',
  dot: 'bg-slate-400',
};

export function StatusBadge({ value, showDot = true, className = '' }) {
  const style = STATUS_STYLES[value] || DEFAULT_STYLE;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight transition-all duration-200 ${style.container} ${className}`}
    >
      {showDot && style.dot && (
        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      )}
      {value}
    </span>
  );
}

export default StatusBadge;