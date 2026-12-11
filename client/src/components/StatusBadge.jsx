const STATUS_STYLES = {
  // Service statuses
  Operational: {
    container: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30',
    dot: 'bg-emerald-500',
  },
  Degraded: {
    container: 'bg-amber-500/15 text-amber-800 border-amber-500/35',
    dot: 'bg-amber-500',
  },
  Outage: {
    container: 'bg-rose-500/15 text-rose-700 border-rose-500/35',
    dot: 'bg-rose-500',
  },

  // Incident severities
  Critical: {
    container: 'bg-rose-600 text-white border-rose-700',
    dot: 'bg-white',
  },
  High: {
    container: 'bg-orange-500/15 text-orange-800 border-orange-500/35',
    dot: 'bg-orange-500',
  },
  Medium: {
    container: 'bg-amber-500/15 text-amber-800 border-amber-500/35',
    dot: 'bg-amber-500',
  },
  Low: {
    container: 'bg-sky-500/15 text-sky-800 border-sky-500/30',
    dot: 'bg-sky-500',
  },

  // Incident workflow statuses
  Investigating: {
    container: 'bg-rose-500/10 text-rose-700 border-rose-500/30',
    dot: 'bg-rose-500',
  },
  Identified: {
    container: 'bg-amber-500/10 text-amber-800 border-amber-500/30',
    dot: 'bg-amber-500',
  },
  Monitoring: {
    container: 'bg-sky-500/10 text-sky-700 border-sky-500/30',
    dot: 'bg-sky-500',
  },
  Resolved: {
    container: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30',
    dot: 'bg-emerald-500',
  },

  // Environments
  Production: {
    container: 'bg-slate-800 text-slate-100 border-slate-700',
    dot: null,
  },
  Staging: {
    container: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: null,
  },
  Development: {
    container: 'bg-slate-100 text-slate-700 border-slate-300',
    dot: null,
  },
};

const DEFAULT_STYLE = {
  container: 'bg-slate-100 text-slate-700 border-slate-300',
  dot: 'bg-slate-400',
};

export function StatusBadge({ value, showDot = true, className = '' }) {
  const style = STATUS_STYLES[value] || DEFAULT_STYLE;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${style.container} ${className}`}
    >
      {showDot && style.dot && (
        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      )}
      {value}
    </span>
  );
}

export default StatusBadge;
