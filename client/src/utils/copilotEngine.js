/**
 * Zero-config, live-data-grounded intelligence & action parser for CloudPulse AI Guide.
 * Supports natural-language service registration, incident reporting/resolution,
 * service deep-dives, fleet telemetry summaries, and 4-step tour guidance.
 */

export const TOUR_STEPS = [
  {
    id: 1,
    tab: 'overview',
    title: 'Overview — Executive Telemetry & SLA',
    description:
      'Start here for real-time fleet KPIs (Total Services, Active Incidents, System Uptime %, Average Latency), the compact AI SRE Autopilot banner, and side-by-side Endpoint Latency vs. System Health Breakdown.',
    lookFor: [
      '200ms warning & 500ms critical SLA threshold markers on the latency chart',
      'Top Unhealthy Services surfaced automatically below the telemetry row',
    ],
  },
  {
    id: 2,
    tab: 'services',
    title: 'Services — 24h Heartbeats & Live Probes',
    description:
      'Inspect every microservice card with its 4px status accent bar, HTTP status pill (200 OK / 429 SLOW / 503 ERR), mini 8-bar latency sparkline, and 24-segment 24h Uptime bar.',
    lookFor: [
      'Filter by Production, Staging, or Development, or use ⌘K instant search',
      'Click any card to open ServiceDetailDrawer or run an on-demand health check',
    ],
  },
  {
    id: 3,
    tab: 'incidents',
    title: 'Incidents — Cascading Health & AI Post-Mortems',
    description:
      'Track disruptions with 4px severity left borders. Creating or resolving incidents automatically cascades the linked service between Outage/Degraded and Operational.',
    lookFor: [
      'Click "AI Auto-Heal" on any open incident for instant autonomous triage',
      'Expand "View AI Post-Mortem" on resolved incidents for Root Cause & Prevention',
    ],
  },
  {
    id: 4,
    tab: 'agent',
    title: 'AI SRE Agent — 4-Phase Autonomous Runbooks',
    description:
      'Trigger an organization-wide Autopilot sweep or enable Routine 30s Auto-Maintenance / Auto-Heal Mode to automatically remediate Degraded/Outage services.',
    lookFor: [
      'Click any Agent Execution Log row to expand its Inspect → Diagnose → Remediate → Verify trace',
      'Check the header Notification Bell for live background maintenance completions',
    ],
  },
];

function findMentionedService(queryLower, services) {
  const sorted = [...services].sort((a, b) => b.name.length - a.name.length);
  return sorted.find((svc) => queryLower.includes(svc.name.toLowerCase())) || null;
}

function parseRegisterServiceCommand(text) {
  const isRegisterIntent =
    /^(?:register|add|create)\s+(?:a\s+)?(?:new\s+)?(?:micro)?service\b/i.test(
      text
    );
  if (!isRegisterIntent) return null;

  const urlMatch = text.match(/https?:\/\/[^\s,]+/i);
  if (!urlMatch) {
    return {
      error:
        'Please include a valid `http://` or `https://` URL, e.g. `Register service Billing API at https://billing.cloudpulse.internal/health`.',
    };
  }

  const endpointUrl = urlMatch[0].replace(/[.)]+$/, '');
  const envMatch = text.match(/\b(production|staging|development)\b/i);
  const environment = envMatch
    ? envMatch[1].charAt(0).toUpperCase() + envMatch[1].slice(1).toLowerCase()
    : 'Production';

  const beforeUrl = text.slice(0, urlMatch.index).trim();
  const name = beforeUrl
    .replace(/^(?:register|add|create)\s+(?:a\s+)?(?:new\s+)?(?:micro)?service\s+/i, '')
    .replace(/\s+(?:at|on|url|endpoint)\s*$/i, '')
    .replace(/^["']|["']$/g, '')
    .trim();

  if (!name) {
    return {
      error:
        'Please include a service name before the URL, e.g. `Register service Billing API at https://billing.cloudpulse.internal/health`.',
    };
  }

  return { name, endpointUrl, environment };
}

function parseReportIncidentCommand(text, services) {
  const isReportIntent =
    /^(?:report|create|open|log)\s+(?:(?:low|medium|high|critical)\s+)?incident\b/i.test(
      text
    );
  if (!isReportIntent) return null;

  const sevMatch = text.match(/\b(critical|high|medium|low)\b/i);
  const severity = sevMatch
    ? sevMatch[1].charAt(0).toUpperCase() + sevMatch[1].slice(1).toLowerCase()
    : 'High';

  const service = findMentionedService(text.toLowerCase(), services);
  if (!service) {
    const names = services.slice(0, 4).map((s) => s.name).join(', ');
    return {
      error: `Could not match a registered service name. Try specifying one of: ${names || 'a registered service'}.`,
    };
  }

  const colonSplit = text.split(':');
  let title = '';
  if (colonSplit.length > 1) {
    title = colonSplit.slice(1).join(':').trim();
  } else {
    const idx = text.toLowerCase().indexOf(service.name.toLowerCase());
    const afterSvc = text.slice(idx + service.name.length).trim();
    title = afterSvc.replace(/^[-–—:,]\s*/, '').trim();
  }

  if (!title) {
    title = `${severity} disruption detected on ${service.name}`;
  }

  return {
    service,
    severity,
    title,
  };
}

export function buildCopilotPlan(rawInput, { services, incidents, agentLogs, metrics }) {
  const text = (rawInput || '').trim();
  const q = text.toLowerCase();

  // 1. Register new service via chat
  const registerParsed = parseRegisterServiceCommand(text);
  if (registerParsed) {
    if (registerParsed.error) {
      return {
        navigateTab: null,
        openServiceId: null,
        asyncCommand: null,
        reply: registerParsed.error,
      };
    }
    return {
      navigateTab: 'services',
      openServiceId: null,
      asyncCommand: 'registerService',
      commandPayload: registerParsed,
      reply: `Registering **${registerParsed.name}** (${registerParsed.environment}) at \`${registerParsed.endpointUrl}\`...`,
    };
  }

  // 2. Resolve all open incidents via chat
  if (
    /\bresolve\s+all\b|\bclose\s+all\b/.test(q) &&
    /\bincident/.test(q)
  ) {
    return {
      navigateTab: 'incidents',
      openServiceId: null,
      asyncCommand: 'resolveAllIncidents',
      reply: 'Resolving all open incidents and generating AI Post-Mortems...',
    };
  }

  // 3. Report incident via chat
  const reportParsed = parseReportIncidentCommand(text, services);
  if (reportParsed) {
    if (reportParsed.error) {
      return {
        navigateTab: null,
        openServiceId: null,
        asyncCommand: null,
        reply: reportParsed.error,
      };
    }
    return {
      navigateTab: 'incidents',
      openServiceId: null,
      asyncCommand: 'reportIncident',
      commandPayload: reportParsed,
      reply: `Reporting **${reportParsed.severity}** incident on **${reportParsed.service.name}**: "${reportParsed.title}"...`,
    };
  }

  // 4. Named service deep dive
  const matchedService = findMentionedService(q, services);
  if (matchedService) {
    return {
      navigateTab: null,
      openServiceId: null,
      asyncCommand: null,
      deepDiveServiceId: matchedService._id,
      reply: `Live telemetry snapshot for **${matchedService.name}**:`,
    };
  }

  // 5. Run live Autopilot sweep
  if (
    /\bautopilot\b|\bsweep\b|\bauto[- ]?heal\b|\bremediate all\b|\bfix all\b/.test(q) &&
    !/how does|explain|what is/.test(q)
  ) {
    return {
      navigateTab: 'agent',
      openServiceId: null,
      asyncCommand: 'autopilot',
      reply: 'Triggering a live **SRE Autopilot** sweep across all unhealthy services and open incidents...',
    };
  }

  // 6. Ping all services
  if (/\bping all\b|\bcheck all\b|\bhealth check all\b|\bprobe all\b/.test(q)) {
    return {
      navigateTab: 'services',
      openServiceId: null,
      asyncCommand: 'pingAll',
      reply: `Running simulated health probes across all **${services.length}** registered services...`,
    };
  }

  // 7. How does the AI SRE Agent work?
  if (/\bsre\b|\bagent\b|\brunbook\b|\bhow does\b/.test(q)) {
    const latest = agentLogs[0];
    const latestSummary = latest
      ? `\n\n**Latest Run:** ${latest.serviceId?.name || 'Service'} · \`${latest.runbookExecuted}\` (${latest.beforeLatencyMs}ms → ${latest.afterLatencyMs}ms). Click the row in the feed to inspect its 4-step trace.`
      : '\n\nNo runs logged yet — try clicking **Run SRE Autopilot** or **AI Auto-Heal** on an open incident.';
    return {
      navigateTab: 'agent',
      openServiceId: null,
      asyncCommand: null,
      reply:
        `Switched to the **AI SRE Agent** console.\n` +
        `• **Symptom Matching:** Routes high latency (>500ms) to *Connection Pool Rotation & Cache Warm-Up*, Outages/Critical alerts to *Traffic Drain & Container Restart*, and Staging/Dev slowdowns to *Shard Rebalance & Index Compaction*.\n` +
        `• **4-Phase Execution:** Every run executes \`Inspect → Diagnose → Remediate → Verify\`, restores healthy latency (18–65ms), generates an incident **Post-Mortem**, and logs an \`AgentAction\` record.` +
        latestSummary,
    };
  }

  // 8. Open Incident Board & Post-Mortems
  if (/\bincident|\bpost[- ]?mortem|\bresolved\b|\broot cause\b/.test(q)) {
    const openInc = incidents.filter((i) => i.status !== 'Resolved');
    const resolvedWithPm = incidents.filter(
      (i) => i.status === 'Resolved' && i.postMortem
    );
    const openList =
      openInc.length > 0
        ? `\n• Active issues: ${openInc.slice(0, 3).map((i) => `"${i.title}" (${i.severity})`).join('; ')}.`
        : '\n• All logged incidents are currently resolved.';
    return {
      navigateTab: 'incidents',
      openServiceId: null,
      asyncCommand: null,
      reply:
        `Opened the **Incidents** board (**${openInc.length} open**, **${incidents.length - openInc.length} resolved**).` +
        openList +
        `\n• You can also say \`Resolve all open incidents\` or \`Report critical incident on <Service>: <Title>\`. (**${resolvedWithPm.length}** AI Post-Mortems ready.)`,
    };
  }

  // 9. Show Services grid
  if (/\bservice|\bgrid\b|\bheartbeat\b|\bsparkline\b|\buptime bar\b/.test(q)) {
    const prodCount = services.filter((s) => s.environment === 'Production').length;
    const stagingCount = services.filter((s) => s.environment === 'Staging').length;
    const devCount = services.filter((s) => s.environment === 'Development').length;
    return {
      navigateTab: 'services',
      openServiceId: null,
      asyncCommand: null,
      reply:
        `Switched to the **Services** grid (**${services.length}** total: ${prodCount} Production, ${stagingCount} Staging, ${devCount} Development).\n` +
        `• Click any service pill below to inspect live telemetry & run actions, or say \`Register service <Name> at <https://...>\`.`,
      servicePills: services.slice(0, 4).map((s) => s._id),
    };
  }

  // 10. Tour request
  if (/\btour\b|\bwalkthrough\b|\bguide me\b/.test(q)) {
    return {
      navigateTab: 'overview',
      openServiceId: null,
      asyncCommand: 'startTour',
      reply: 'Starting the interactive **4-Step Feature Tour** from the Overview dashboard.',
    };
  }

  // 11. Summarize fleet health / default
  const unhealthy = services.filter(
    (s) => s.status === 'Outage' || s.status === 'Degraded'
  );
  const openIncidents = incidents.filter((i) => i.status !== 'Resolved');
  const unhealthyDetails =
    unhealthy.length > 0
      ? `\n• **Needs attention:** ${unhealthy
          .map((s) => `${s.name} (${s.status}, ${s.latencyMs}ms)`)
          .join(', ')}.`
      : '\n• All registered services are **Operational**.';

  return {
    navigateTab: /\boverview\b|\bsla\b|\bchart\b/.test(q) ? 'overview' : null,
    openServiceId: null,
    asyncCommand: null,
    reply:
      `**Live Fleet Health Summary:**\n` +
      `• **Services:** ${metrics.operationalCount}/${metrics.totalServices} Operational (${metrics.uptimePct} uptime)\n` +
      `• **Average Latency:** ${metrics.avgLatency !== null ? `${metrics.avgLatency}ms` : '—'} · **Open Incidents:** ${openIncidents.length}` +
      unhealthyDetails +
      `\n• **SRE Agent Runs:** ${agentLogs.length} recorded.`,
    servicePills: (unhealthy.length > 0 ? unhealthy : services).slice(0, 3).map((s) => s._id),
  };
}
