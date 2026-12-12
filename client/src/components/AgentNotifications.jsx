import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { formatRelativeTime, formatTimestamp } from '../utils/formatters';

const ACTIVITY_META = {
  completed: {
    icon: CheckCircle2,
    iconClass: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    label: 'Completed',
  },
  all_clear: {
    icon: Info,
    iconClass: 'bg-slate-100 text-slate-600 border-slate-200',
    label: 'All Clear',
  },
  action_needed: {
    icon: AlertTriangle,
    iconClass: 'bg-amber-50 text-amber-600 border-amber-200',
    label: 'Action Needed',
  },
};

export function AgentNotifications({
  activities = [],
  unreadCount = 0,
  onMarkAllRead,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Agent notifications (${unreadCount} unread)`}
        title="SRE Agent Activity & Notifications"
        className="relative inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
      >
        <Bell className="h-3.5 w-3.5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-emerald-500 px-1 font-mono text-[10px] font-bold text-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Agent Activity & Notifications"
          className="absolute right-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-slate-900">
                Agent Activity
              </h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                  {unreadCount} new
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 transition hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          </div>

          <div className="max-h-80 divide-y divide-[#E2E8F0] overflow-y-auto">
            {activities.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Bell className="mx-auto h-6 w-6 text-slate-300" />
                <p className="mt-2 text-xs font-semibold text-slate-700">
                  No agent tasks recorded yet
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Routine 30s health sweeps and SRE auto-heal completions will appear here.
                </p>
              </div>
            ) : (
              activities.map((item) => {
                const meta =
                  ACTIVITY_META[item.status] || ACTIVITY_META.completed;
                const Icon = meta.icon;

                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3 px-4 py-3 transition ${
                      item.read ? 'bg-white' : 'bg-emerald-50/25'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${meta.iconClass}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">
                          {item.title}
                        </p>
                        {!item.read && (
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                          />
                        )}
                      </div>

                      {item.detail && (
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                          {item.detail}
                        </p>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {item.latencyDelta && (
                          <span className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                            {item.latencyDelta}
                          </span>
                        )}
                        <span
                          title={formatTimestamp(item.timestamp)}
                          className="font-mono text-[10px] text-slate-400"
                        >
                          {formatRelativeTime(item.timestamp)}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                          {item.source}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AgentNotifications;
