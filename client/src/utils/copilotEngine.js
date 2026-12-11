/**
 * Zero-config, live-data-grounded intelligence engine for the CloudPulse AI Copilot.
 * Matches user intent against live services, incidents, agentLogs, and metrics,
 * returning structured guidance plus optional UI navigation or async actions.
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
      'Trigger an organization-wide Autopilot sweep or enable Auto-Heal Mode to automatically remediate Degraded/Outage services whenever detected.',
    lookFor: [
      'Click any Agent Execution Log row to expand its Inspect → Diagnose → Remediate → Verify trace',
      'Observe live before/after latency recovery pills (e.g. 1840ms → 34ms)',
    ],
  },
];

function findMentionedService(queryLower, services) {
  const sorted = [...services].sort((a, b) => b.name.length - a.name.length);
  return sorted.find((svc) => queryLower.includes(svc.name.toLowerCase())) || null;
}

export function buildCopilotPlan(rawInput, { services, incidents, agentLogs, metrics }) {
  const text = (rawInput || '').trim();
  const q = text.toLowerCase();

  // 1. Named service inspection
  const matchedService = findMentionedService(q, services);
  if (matchedService) {
    const linkedOpen = incidents.filter(
      (i) =>
        (i.serviceId?._id || i.serviceId) === matchedService._id &&
        i.status !== 'Resolved'
    );
    const linkedResolved = incidents.filter(
      (i) =>
        (i.serviceId?._id || i.serviceId) === matchedService._id &&
        i.status === 'Resolved'
    );
    return {
      navigateTab: null,
      openServiceId: matchedService._id,
      asyncCommand: null,
      reply:
        `Opened **${matchedService.name}** (${matchedService.environment}) in the detail drawer.\n` +
        `• Status: **${matchedService.status}** · Latency: **${matchedService.latencyMs ?? 0}ms**\n` +
        `• Endpoint: \`${matchedService.endpointUrl}\`\n` +
        `• Linked Incidents: **${linkedOpen.length} open**, ${linkedResolved.length} resolved` +
        (linkedOpen.length > 0
          ? ` (active: "${linkedOpen[0].title}")`
          : '.'),
      suggestedChips: [
        linkedOpen.length > 0 ? 'Run a live Autopilot sweep' : 'Summarize current fleet health',
        'Show me the Services grid',
      ],
    };
  }

  // 2. Run live Autopilot sweep
  if (
    /\bautopilot\b|\bsweep\b|\bauto[- ]?heal\b|\bremediate all\b|\bfix all\b/.test(q) &&
    !/how does|explain|what is/.test(q)
  ) {
    return {
      navigateTab: 'agent',
      openServiceId: null,
      asyncCommand: 'autopilot',
      reply: 'Triggering a live **SRE Autopilot** sweep across all unhealthy services and open incidents...',
      suggestedChips: ['Summarize current fleet health', 'Open Incident Board & Post-Mortems'],
    };
  }

  // 3. Ping all services
  if (/\bping all\b|\bcheck all\b|\bhealth check all\b|\bprobe all\b/.test(q)) {
    return {
      navigateTab: 'services',
      openServiceId: null,
      asyncCommand: 'pingAll',
      reply: `Running simulated health probes across all **${services.length}** registered services...`,
      suggestedChips: ['Summarize current fleet health', 'Run a live Autopilot sweep'],
    };
  }

  // 4. How does the AI SRE Agent work?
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
      suggestedChips: ['Run a live Autopilot sweep', 'Open Incident Board & Post-Mortems'],
    };
  }

  // 5. Open Incident Board & Post-Mortems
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
        `\n• **What to look at:** 4px severity left stripes, **AI Auto-Heal** buttons on open rows, and **View AI Post-Mortem** cards on **${resolvedWithPm.length}** resolved incident(s).`,
      suggestedChips:
        openInc.length > 0
          ? ['Run a live Autopilot sweep', 'Summarize current fleet health']
          : ['Show me the Services grid', 'How does the AI SRE Agent work?'],
    };
  }

  // 6. Show Services grid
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
        `• **What to look at:** 4px top status bar, HTTP status pills (\`200 OK\` / \`429 SLOW\` / \`503 ERR\`), 8-bar latency sparklines, and 24-segment **24h Uptime** bars.\n` +
        `• Tip: Click any card to open its **ServiceDetailDrawer** or ask me *"Inspect <Service Name>"*.`,
      suggestedChips: ['Summarize current fleet health', 'Open Incident Board & Post-Mortems'],
    };
  }

  // 7. Tour request
  if (/\btour\b|\bwalkthrough\b|\bguide me\b/.test(q)) {
    return {
      navigateTab: 'overview',
      openServiceId: null,
      asyncCommand: 'startTour',
      reply: 'Starting the interactive **4-Step Feature Tour** from the Overview dashboard.',
      suggestedChips: [],
    };
  }

  // 8. Summarize fleet health / Overview / general default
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
    suggestedChips:
      unhealthy.length > 0
        ? [
            `Inspect ${unhealthy[0].name}`,
            'Run a live Autopilot sweep',
            'Open Incident Board & Post-Mortems',
          ]
        : [
            'Show me the Services grid',
            'How does the AI SRE Agent work?',
            'Open Incident Board & Post-Mortems',
          ],
  };
}
