import { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Loader2,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { formatRelativeTime } from '../utils/formatters';

const PHASE_STYLES = {
  Inspect: 'border-sky-200 bg-sky-50 text-sky-700',
  Diagnose: 'border-amber-200 bg-amber-50 text-amber-800',
  Remediate: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  Verify: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

const OUTCOME_STYLES = {
  Resolved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Mitigated: 'border-amber-200 bg-amber-50 text-amber-800',
  Escalated: 'border-rose-200 bg-rose-50 text-rose-700',
};

/**
 * Compact AI SRE Autopilot Banner for the Overview tab.
 */
export function SreAutopilotBanner({
  services = [],
  incidents = [],
  agentLogs = [],
  runningAutopilot,
  autoHealMode,
  routineMaintenance,
  backendError,
  onToggleAutoHeal,
  onToggleRoutineMaintenance,
  onRunAutopilot,
  onOpenAgentTab,
}) {
  const unhealthyCount = services.filter(
    (svc) => svc.status === 'Outage' || svc.status === 'Degraded'
  ).length;
  const openIncidentCount = incidents.filter(
    (inc) => inc.status !== 'Resolved'
  ).length;
  const latestLog = agentLogs[0] || null;

  return (
    <section
      aria-label="AI SRE Autopilot Summary"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-soft"
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
          <Bot className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-slate-900">
              AI SRE Autopilot
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {runningAutopilot ? 'Diagnosing...' : 'Ready'}
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                unhealthyCount > 0 || openIncidentCount > 0
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-600'
              }`}
            >
              {unhealthyCount} unhealthy · {openIncidentCount} open
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {latestLog
              ? `Last run: ${latestLog.serviceId?.name || 'Service'} (${latestLog.beforeLatencyMs}ms → ${latestLog.afterLatencyMs}ms, ${formatRelativeTime(latestLog.createdAt)})`
              : 'Autonomous symptom triage, runbook remediation, and AI post-mortem synthesis.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5">
          <span className="text-[11px] font-medium text-slate-600">
            Routine 30s
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={routineMaintenance}
            aria-label="Toggle Routine Auto-Maintenance"
            onClick={() => onToggleRoutineMaintenance?.(!routineMaintenance)}
            className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
              routineMaintenance ? 'bg-emerald-500' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ${
                routineMaintenance ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5">
          <span className="text-[11px] font-medium text-slate-600">
            Auto-Heal
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={autoHealMode}
            aria-label="Toggle Auto-Heal Mode"
            onClick={() => onToggleAutoHeal(!autoHealMode)}
            className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
              autoHealMode ? 'bg-emerald-500' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform duration-200 ${
                autoHealMode ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={onRunAutopilot}
          disabled={runningAutopilot || Boolean(backendError)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {runningAutopilot ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
              Diagnosing &amp; Remediating...
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              Run SRE Autopilot
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenAgentTab}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Logs ({agentLogs.length})
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}

/**
 * Full AI SRE Autopilot Command Center with collapsed-by-default execution traces.
 */
export function SreAgentPanel({
  services = [],
  incidents = [],
  agentLogs = [],
  runningAutopilot,
  remediatingId,
  autoHealMode,
  routineMaintenance,
  backendError,
  onToggleAutoHeal,
  onToggleRoutineMaintenance,
  onRunAutopilot,
}) {
  // Collapsed by default: only expands when user clicks a run row.
  const [expandedRunIds, setExpandedRunIds] = useState(() => new Set());
  const [showAllLogs, setShowAllLogs] = useState(false);

  const unhealthyCount = services.filter(
    (svc) => svc.status === 'Outage' || svc.status === 'Degraded'
  ).length;
  const openIncidentCount = incidents.filter(
    (inc) => inc.status !== 'Resolved'
  ).length;

  const isBusy = runningAutopilot || Boolean(remediatingId);

  const toggleRunExpanded = (key) => {
    setExpandedRunIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const visibleLogs = showAllLogs ? agentLogs : agentLogs.slice(0, 8);

  return (
    <section
      aria-labelledby="sre-agent-heading"
      className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-soft"
    >
      {/* Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 bg-slate-900 px-5 py-4 text-slate-100">
        <div className="flex items-start gap-3 sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-400/30">
            <Bot className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="sre-agent-heading"
                className="font-display text-sm font-bold tracking-tight text-white sm:text-base"
              >
                Autonomous SRE Agent
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                {isBusy ? 'Executing Runbook' : 'Ready'}
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                  unhealthyCount > 0 || openIncidentCount > 0
                    ? 'border-amber-500/35 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700 bg-slate-800 text-slate-300'
                }`}
              >
                {unhealthyCount > 0 || openIncidentCount > 0 ? (
                  <>
                    <Zap className="h-3 w-3 text-amber-400" />
                    {unhealthyCount} unhealthy · {openIncidentCount} open
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3 w-3 text-emerald-400" />
                    0 active issues
                  </>
                )}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Click any run row to inspect its 4-step INSPECT / DIAGNOSE / REMEDIATE / VERIFY trace
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-3 py-1.5">
            <span className="text-xs font-medium text-slate-200">
              Routine Auto-Maintenance
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={routineMaintenance}
              aria-label="Toggle Routine Auto-Maintenance"
              onClick={() => onToggleRoutineMaintenance?.(!routineMaintenance)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                routineMaintenance ? 'bg-emerald-500' : 'bg-slate-600'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                  routineMaintenance ? 'translate-x-4' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-3 py-1.5">
            <span className="text-xs font-medium text-slate-200">
              Auto-Heal Mode
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={autoHealMode}
              aria-label="Toggle Auto-Heal Mode"
              onClick={() => onToggleAutoHeal(!autoHealMode)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                autoHealMode ? 'bg-emerald-500' : 'bg-slate-600'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                  autoHealMode ? 'translate-x-4' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={onRunAutopilot}
            disabled={runningAutopilot || Boolean(backendError)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-sm transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {runningAutopilot ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Diagnosing &amp; Remediating...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Run SRE Autopilot
              </>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Agent Execution Feed */}
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-slate-500" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Agent Execution Logs
            </h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-600">
              {agentLogs.length}
            </span>
          </div>

          {agentLogs.length > 8 && (
            <button
              type="button"
              onClick={() => setShowAllLogs((prev) => !prev)}
              className="text-xs font-semibold text-slate-600 transition hover:text-slate-900"
            >
              {showAllLogs ? 'Show recent 8' : `View all ${agentLogs.length} runs`}
            </button>
          )}
        </div>

        {agentLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-10 text-center">
            <Cpu className="h-6 w-6 text-slate-400" />
            <p className="mt-2 text-xs font-semibold text-slate-700">
              No autonomous remediation runs recorded yet
            </p>
            <p className="mt-1 max-w-md text-[11px] text-slate-500">
              Click <span className="font-semibold text-slate-700">Run SRE Autopilot</span> above or{' '}
              <span className="font-semibold text-slate-700">AI Auto-Heal</span> on any open incident to execute and log a 4-phase runbook.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0]">
            {visibleLogs.map((log) => {
              const key = log._id || log.runId;
              const isExpanded = expandedRunIds.has(key);
              const serviceName = log.serviceId?.name || 'Monitored Service';
              const outcomeStyle =
                OUTCOME_STYLES[log.outcome] ||
                'border-slate-200 bg-slate-100 text-slate-700';

              return (
                <div key={key} className="bg-white">
                  <button
                    type="button"
                    onClick={() => toggleRunExpanded(key)}
                    aria-expanded={isExpanded}
                    className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#F8FAFC]"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {serviceName}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        {log.runbookExecuted}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${outcomeStyle}`}
                      >
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        {log.outcome}
                      </span>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-700">
                        <span className="text-rose-600">{log.beforeLatencyMs}ms</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="text-emerald-600">{log.afterLatencyMs}ms</span>
                      </span>

                      <span className="font-mono text-[11px] tabular-nums text-slate-400">
                        {formatRelativeTime(log.createdAt)}
                      </span>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                        {isExpanded ? (
                          <>
                            Hide 4-Step Trace
                            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                          </>
                        ) : (
                          <>
                            View 4-Step Trace
                            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                          </>
                        )}
                      </span>
                    </div>
                  </button>

                  {isExpanded && Array.isArray(log.steps) && log.steps.length > 0 && (
                    <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-500">
                        <span>
                          RUN {log.runId} · TRIGGER: {log.trigger}
                          {log.incidentId?.title ? ` · INCIDENT: ${log.incidentId.title}` : ''}
                        </span>
                        <span>DURATION: {log.durationMs}ms</span>
                      </div>
                      <ol className="space-y-1.5">
                        {log.steps.map((step, idx) => (
                          <li
                            key={`${key}-step-${idx}`}
                            className="flex flex-col gap-1 font-mono text-[11px] sm:flex-row sm:items-baseline sm:gap-2.5"
                          >
                            <span
                              className={`inline-flex w-20 shrink-0 justify-center rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                PHASE_STYLES[step.phase] ||
                                'border-slate-200 bg-slate-100 text-slate-700'
                              }`}
                            >
                              {step.phase}
                            </span>
                            <span className="leading-relaxed text-slate-700">
                              {step.message}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default SreAgentPanel;
