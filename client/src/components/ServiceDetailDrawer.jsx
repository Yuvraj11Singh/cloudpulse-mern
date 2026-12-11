import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Gauge,
  Loader2,
  ShieldAlert,
  X,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import PostMortemCard from './PostMortemCard';
import { formatRelativeTime, formatTimestamp } from '../utils/formatters';
import { buildHeartbeat, uptimePct } from '../utils/heartbeat';

function incidentServiceId(incident) {
  const sid = incident?.serviceId;
  if (!sid) return null;
  if (typeof sid === 'object') return sid._id ? String(sid._id) : null;
  return String(sid);
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for non-secure contexts / older browsers.
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export function ServiceDetailDrawer({
  service,
  incidents = [],
  isOpen,
  onClose,
  onPing,
  isPinging,
}) {
  const [copied, setCopied] = useState(false);
  const [renderService, setRenderService] = useState(null);
  const closeTimerRef = useRef(null);

  // Keep the last service mounted during the close slide-out animation.
  useEffect(() => {
    if (isOpen && service) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setRenderService(service);
    } else if (!isOpen && renderService) {
      closeTimerRef.current = setTimeout(() => {
        setRenderService(null);
        closeTimerRef.current = null;
      }, 300);
    }
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, service]);

  // Escape to close.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const displayed = service || renderService;

  const serviceIncidents = useMemo(() => {
    if (!displayed?._id) return [];
    const sid = String(displayed._id);
    return incidents
      .filter((inc) => incidentServiceId(inc) === sid)
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [incidents, displayed?._id]);

  const heartbeat = useMemo(
    () => (displayed ? buildHeartbeat(displayed._id, displayed.status) : []),
    [displayed],
  );
  const pct = uptimePct(heartbeat);

  if (!displayed) return null;

  const segmentClass =
    displayed.status === 'Operational'
      ? 'bg-emerald-400/80'
      : displayed.status === 'Degraded'
        ? 'bg-amber-400/80'
        : 'bg-rose-400/80';

  const latencyColor =
    displayed.latencyMs >= 1000
      ? 'text-rose-500'
      : displayed.latencyMs >= 250
        ? 'text-amber-600'
        : 'text-emerald-600';

  const handleCopy = async () => {
    const ok = await copyToClipboard(displayed.endpointUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-40 ${isOpen ? '' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      {/* Scrim */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-slate-900/30 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {/* Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Details for ${displayed.name}`}
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-slate-200/70 bg-white/90 shadow-soft backdrop-blur-md transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/60 px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={displayed.environment} showDot={false} />
              <StatusBadge value={displayed.status} />
            </div>
            <h2 className="font-display mt-3 truncate text-lg font-bold tracking-tight text-slate-800">
              {displayed.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Registered {formatTimestamp(displayed.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg border border-slate-200/70 bg-white/80 p-2 text-slate-500 shadow-soft backdrop-blur-md transition duration-200 hover:bg-white hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* Endpoint */}
          <section aria-label="Endpoint">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Endpoint
            </h3>
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-slate-200/60 bg-slate-50/60 p-3">
              <a
                href={displayed.endpointUrl}
                target="_blank"
                rel="noreferrer"
                title={displayed.endpointUrl}
                className="min-w-0 flex-1 break-all font-mono text-xs leading-relaxed text-slate-600 transition duration-200 hover:text-slate-800"
              >
                {displayed.endpointUrl}
              </a>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy endpoint URL"
                  title="Copy endpoint URL"
                  className={`rounded-lg border p-1.5 shadow-soft transition duration-200 ${
                    copied
                      ? 'border-emerald-200/70 bg-emerald-50 text-emerald-600'
                      : 'border-slate-200/70 bg-white/80 text-slate-500 hover:bg-white hover:text-slate-700'
                  }`}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <a
                  href={displayed.endpointUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open endpoint in new tab"
                  title="Open endpoint"
                  className="rounded-lg border border-slate-200/70 bg-white/80 p-1.5 text-slate-500 shadow-soft transition duration-200 hover:bg-white hover:text-slate-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
            {copied && (
              <p className="mt-1.5 text-[11px] font-medium text-emerald-600">
                Copied to clipboard
              </p>
            )}
          </section>

          {/* Stats */}
          <section aria-label="Service statistics" className="mt-6">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Statistics
            </h3>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200/60 bg-slate-50/60 p-3.5">
                <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  <Gauge className="h-3 w-3" /> Latency
                </span>
                <span
                  className={`mt-1 block font-mono text-base font-semibold tabular-nums ${latencyColor}`}
                >
                  {displayed.latencyMs ?? 0} ms
                </span>
              </div>
              <div className="rounded-lg border border-slate-200/60 bg-slate-50/60 p-3.5">
                <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  <Clock className="h-3 w-3" /> Last checked
                </span>
                <span
                  title={formatTimestamp(displayed.lastCheckedAt)}
                  className="mt-1 block font-mono text-base font-semibold tabular-nums text-slate-700"
                >
                  {formatRelativeTime(displayed.lastCheckedAt)}
                </span>
                <span className="mt-0.5 block text-[11px] tabular-nums text-slate-400">
                  {displayed.lastCheckedAt
                    ? formatTimestamp(displayed.lastCheckedAt)
                    : 'Not checked yet'}
                </span>
              </div>
            </div>

            <div className="mt-3 rounded-lg border border-slate-200/60 bg-slate-50/60 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Uptime · last 24 checks
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-slate-600">
                  {pct}%
                </span>
              </div>
              <div
                className="mt-2.5 flex items-center gap-[3px]"
                role="img"
                aria-label={`${pct}% uptime over last 24 checks`}
              >
                {heartbeat.map((seg) => (
                  <div
                    key={seg.key}
                    title={seg.healthy ? 'Healthy' : 'Missed check'}
                    className={`h-2 flex-1 rounded-full transition duration-300 ${
                      seg.healthy ? segmentClass : 'bg-rose-200/70'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onPing?.(displayed._id)}
              disabled={isPinging}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200/70 bg-white/85 px-3 py-2.5 text-xs font-semibold text-slate-700 shadow-soft backdrop-blur-md transition duration-200 hover:bg-white hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPinging ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                  Checking…
                </>
              ) : (
                <>
                  <Activity className="h-4 w-4 text-emerald-600" />
                  Run Health Check
                </>
              )}
            </button>
          </section>

          {/* Incident timeline */}
          <section aria-label="Incident history" className="mt-8">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Incident timeline
              </h3>
              <span className="font-mono text-[11px] tabular-nums text-slate-400">
                {serviceIncidents.length} total
              </span>
            </div>

            {serviceIncidents.length === 0 ? (
              <div className="mt-3 rounded-lg border border-dashed border-slate-200/70 bg-white/60 px-4 py-8 text-center backdrop-blur-md">
                <ShieldAlert className="mx-auto h-6 w-6 text-slate-300" />
                <p className="mt-2 text-xs font-medium text-slate-500">
                  No incidents recorded for this service
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  Open and resolved incidents for {displayed.name} will appear here.
                </p>
              </div>
            ) : (
              <ol className="relative mt-4 space-y-4 border-l border-slate-200/70 pl-5">
                {serviceIncidents.map((incident) => (
                  <li key={incident._id} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                        incident.status === 'Resolved'
                          ? 'bg-emerald-400'
                          : 'bg-rose-400'
                      }`}
                    />
                    <div className="rounded-lg border border-slate-200/60 bg-white/70 p-3.5 shadow-soft backdrop-blur-md">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge value={incident.severity} showDot={false} />
                        <StatusBadge value={incident.status} />
                      </div>
                      <h4 className="mt-2 text-sm font-semibold text-slate-800">
                        {incident.title}
                      </h4>
                      {incident.description && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          {incident.description}
                        </p>
                      )}
                      <p className="mt-2 font-mono text-[11px] tabular-nums text-slate-400">
                        Opened {formatRelativeTime(incident.createdAt)} ·{' '}
                        {formatTimestamp(incident.createdAt)}
                        {incident.resolvedAt && (
                          <span className="text-emerald-600">
                            {' '}
                            · Resolved {formatTimestamp(incident.resolvedAt)}
                          </span>
                        )}
                      </p>
                      {incident.status === 'Resolved' && incident.postMortem && (
                        <PostMortemCard postMortem={incident.postMortem} compact />
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}

export default ServiceDetailDrawer;