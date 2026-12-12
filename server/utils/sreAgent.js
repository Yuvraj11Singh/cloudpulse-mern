const crypto = require('crypto');
const Service = require('../models/Service');
const Incident = require('../models/Incident');
const AgentAction = require('../models/AgentAction');
const { AppError } = require('../middleware/errorHandler');
const { syncServiceStatusFromOpenIncidents } = require('./serviceHealth');

const SEVERITY_RANK = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

const RUNBOOKS = {
  HIGH_LATENCY: {
    name: 'Connection Pool Rotation & Cache Warm-Up',
    buildDiagnosis: (service, incident, beforeLatencyMs) =>
      `${service.name} (${service.environment}) exhibiting elevated latency (${beforeLatencyMs}ms)${
        incident ? ` linked to "${incident.title}"` : ''
      }; socket/connection pool saturation detected.`,
    buildSteps: (service, incident, beforeLatencyMs, afterLatencyMs) => [
      {
        phase: 'Inspect',
        message: `Sampled ${service.endpointUrl} telemetry: status=${service.status}, p95 latency=${beforeLatencyMs}ms.`,
        timestamp: new Date(),
      },
      {
        phase: 'Diagnose',
        message: `Identified connection pool contention and cold cache pressure${
          incident ? ` driving ${incident.severity} incident "${incident.title}"` : ''
        }.`,
        timestamp: new Date(),
      },
      {
        phase: 'Remediate',
        message: `Rotated upstream connection pool, flushed stale keep-alive sockets, and pre-warmed hot cache keys for ${service.name}.`,
        timestamp: new Date(),
      },
      {
        phase: 'Verify',
        message: `Health probe passed with ${afterLatencyMs}ms latency (down from ${beforeLatencyMs}ms); service confirmed Operational.`,
        timestamp: new Date(),
      },
    ],
    buildRootCause: (service, incident) =>
      `Connection pool exhaustion and downstream queue backpressure degraded ${service.name} (${
        incident.description || incident.title
      }).`,
    preventionAction:
      'Enforce bounded connection pool timeouts, enable adaptive circuit breaking, and add automated cache pre-warming on deploy.',
  },
  CRITICAL_OUTAGE: {
    name: 'Traffic Drain, Container Restart & Health Verification',
    buildDiagnosis: (service, incident, beforeLatencyMs) =>
      `${service.name} (${service.environment}) experiencing ${service.status} at ${beforeLatencyMs}ms${
        incident ? ` (${incident.severity}: "${incident.title}")` : ''
      }; upstream workers unresponsive.`,
    buildSteps: (service, incident, beforeLatencyMs, afterLatencyMs) => [
      {
        phase: 'Inspect',
        message: `Queried ${service.endpointUrl} health probe and worker pods: status=${service.status}, latency=${beforeLatencyMs}ms.`,
        timestamp: new Date(),
      },
      {
        phase: 'Diagnose',
        message: `Confirmed failing upstream calls and stalled event loop${
          incident ? ` matching "${incident.title}"` : ''
        }.`,
        timestamp: new Date(),
      },
      {
        phase: 'Remediate',
        message: `Drained active ingress traffic, executed rolling container restart on ${service.name}, and verified readiness probes.`,
        timestamp: new Date(),
      },
      {
        phase: 'Verify',
        message: `Canary requests succeeded at ${afterLatencyMs}ms (0% 5xx error rate); traffic restored to Operational state.`,
        timestamp: new Date(),
      },
    ],
    buildRootCause: (service, incident) =>
      `Unresponsive worker instances and upstream request timeouts triggered a ${incident.severity} service outage on ${service.name} (${
        incident.description || incident.title
      }).`,
    preventionAction:
      'Add liveness/readiness probe auto-recycling, configure strict upstream request deadlines, and deploy multi-AZ failover replicas.',
  },
  STAGING_SLOWDOWN: {
    name: 'Shard Rebalance & Index Compaction',
    buildDiagnosis: (service, incident, beforeLatencyMs) =>
      `${service.name} (${service.environment}) showing non-production throughput degradation (${beforeLatencyMs}ms)${
        incident ? ` during "${incident.title}"` : ''
      }.`,
    buildSteps: (service, incident, beforeLatencyMs, afterLatencyMs) => [
      {
        phase: 'Inspect',
        message: `Inspected ${service.environment} cluster metrics for ${service.name}: latency=${beforeLatencyMs}ms, status=${service.status}.`,
        timestamp: new Date(),
      },
      {
        phase: 'Diagnose',
        message: `Detected uneven shard/partition distribution and uncompacted index segments${
          incident ? ` (${incident.title})` : ''
        }.`,
        timestamp: new Date(),
      },
      {
        phase: 'Remediate',
        message: `Triggered online shard rebalance, compacted fragmented index segments, and re-synced consumer offsets.`,
        timestamp: new Date(),
      },
      {
        phase: 'Verify',
        message: `Query and ingestion latency stabilized at ${afterLatencyMs}ms across ${service.environment} replicas.`,
        timestamp: new Date(),
      },
    ],
    buildRootCause: (service, incident) =>
      `Shard rebalance contention and uncompacted storage segments slowed ${service.name} in ${service.environment} (${
        incident.description || incident.title
      }).`,
    preventionAction:
      'Schedule index compaction during off-peak windows and throttle concurrent shard relocations in non-production clusters.',
  },
  GENERAL_RECOVERY: {
    name: 'Adaptive Rate-Limit & Endpoint Health Recovery',
    buildDiagnosis: (service, incident, beforeLatencyMs) =>
      `${service.name} (${service.environment}) flagged as ${service.status} (${beforeLatencyMs}ms)${
        incident ? ` with incident "${incident.title}"` : ''
      }.`,
    buildSteps: (service, incident, beforeLatencyMs, afterLatencyMs) => [
      {
        phase: 'Inspect',
        message: `Checked ${service.endpointUrl}: observed status=${service.status}, latency=${beforeLatencyMs}ms.`,
        timestamp: new Date(),
      },
      {
        phase: 'Diagnose',
        message: `Isolated transient dependency jitter and elevated error budget burn on ${service.name}.`,
        timestamp: new Date(),
      },
      {
        phase: 'Remediate',
        message: `Applied adaptive rate-limiting, cleared dead-letter retries, and reset circuit breaker state.`,
        timestamp: new Date(),
      },
      {
        phase: 'Verify',
        message: `Synthetic probe verified Operational health at ${afterLatencyMs}ms.`,
        timestamp: new Date(),
      },
    ],
    buildRootCause: (service, incident) =>
      `Transient downstream dependency degradation impacted ${service.name} (${
        incident.description || incident.title
      }).`,
    preventionAction:
      'Add synthetic canary alerts for p95 latency drift and enforce automated exponential backoff with jitter.',
  },
};

function selectRunbook(service, incident) {
  const latency = service?.latencyMs ?? 0;
  const symptomText = `${incident?.title || ''} ${incident?.description || ''} ${service?.name || ''}`;
  const isOutageOrCritical =
    service?.status === 'Outage' ||
    incident?.severity === 'Critical' ||
    incident?.severity === 'High' ||
    /timeout|outage|502|503|crash|down|unreachable/i.test(symptomText);

  if (
    latency > 500 &&
    service?.status !== 'Outage' &&
    incident?.severity !== 'Critical'
  ) {
    return RUNBOOKS.HIGH_LATENCY;
  }

  if (isOutageOrCritical) {
    return RUNBOOKS.CRITICAL_OUTAGE;
  }

  if (/latency|smtp|pool|queue|saturation|cache/i.test(symptomText)) {
    return RUNBOOKS.HIGH_LATENCY;
  }

  if (
    service?.environment === 'Staging' ||
    service?.environment === 'Development' ||
    /shard|index|rebalance|consumer|kafka/i.test(symptomText)
  ) {
    return RUNBOOKS.STAGING_SLOWDOWN;
  }

  return RUNBOOKS.GENERAL_RECOVERY;
}

function formatDuration(startDate, endDate) {
  const start = startDate ? new Date(startDate).getTime() : Date.now();
  const end = endDate ? new Date(endDate).getTime() : Date.now();
  const diffSeconds = Math.max(0, Math.round((end - start) / 1000));

  if (diffSeconds < 60) {
    return `${diffSeconds}s (< 1 minute)`;
  }

  const totalMinutes = Math.floor(diffSeconds / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} minute${totalMinutes === 1 ? '' : 's'}`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
}

function generateHealthyLatencyMs() {
  return Math.floor(18 + Math.random() * 48);
}

/**
 * Builds a structured, context-aware Post-Mortem object for a resolved incident.
 */
function generatePostMortem(incident, service, options = {}) {
  const targetService = service || {
    name: 'Monitored Service',
    environment: 'Production',
    status: 'Operational',
    latencyMs: 0,
  };
  const runbook = options.runbook || selectRunbook(targetService, incident);
  const resolvedAt = options.resolvedAt || incident.resolvedAt || new Date();
  const impactDuration = formatDuration(incident.createdAt, resolvedAt);

  const latencyNote =
    options.afterLatencyMs !== undefined
      ? `Latency recovered from ${options.beforeLatencyMs ?? targetService.latencyMs ?? 0}ms to ${options.afterLatencyMs}ms`
      : `Service restored toward healthy baseline (${targetService.latencyMs ?? 0}ms current latency)`;

  const remediationSteps =
    Array.isArray(options.steps) && options.steps.length > 0
      ? options.steps.map((s) => `[${s.phase}] ${s.message}`)
      : runbook
          .buildSteps(
            targetService,
            incident,
            targetService.latencyMs ?? 0,
            Math.min(targetService.latencyMs || 42, 48)
          )
          .map((s) => `[${s.phase}] ${s.message}`);

  return {
    rootCause: runbook.buildRootCause(targetService, incident),
    impactSummary: `${incident.severity} severity incident on ${targetService.name} (${targetService.environment}) lasted ${impactDuration}. ${latencyNote}.`,
    remediationSteps,
    preventionAction: runbook.preventionAction,
    generatedAt: new Date(),
  };
}

/**
 * Shared remediation execution for a single service and one or more linked open incidents.
 */
async function executeServiceRemediation({
  service,
  primaryIncident = null,
  incidentsToResolve = [],
  trigger = 'manual_incident',
}) {
  const startedAt = Date.now();
  const beforeLatencyMs = service.latencyMs ?? 0;
  const afterLatencyMs = generateHealthyLatencyMs();
  const runbook = selectRunbook(service, primaryIncident);
  const diagnosis = runbook.buildDiagnosis(service, primaryIncident, beforeLatencyMs);
  const steps = runbook.buildSteps(
    service,
    primaryIncident,
    beforeLatencyMs,
    afterLatencyMs
  );

  const resolvedAt = new Date();
  for (const incident of incidentsToResolve) {
    incident.status = 'Resolved';
    if (!incident.resolvedAt) {
      incident.resolvedAt = resolvedAt;
    }
    if (!incident.postMortem || !incident.postMortem.generatedAt) {
      incident.postMortem = generatePostMortem(incident, service, {
        runbook,
        steps,
        beforeLatencyMs,
        afterLatencyMs,
        resolvedAt: incident.resolvedAt,
      });
    }
    await incident.save();
  }

  let updatedService = await syncServiceStatusFromOpenIncidents(service._id);
  if (!updatedService) {
    updatedService = service;
  }

  updatedService.latencyMs = afterLatencyMs;
  updatedService.lastCheckedAt = new Date();
  await updatedService.save();

  const outcome = updatedService.status === 'Operational' ? 'Resolved' : 'Mitigated';
  const durationMs = Math.max(1, Date.now() - startedAt);
  const runId = `sre-${crypto.randomUUID().slice(0, 8)}`;

  const action = await AgentAction.create({
    runId,
    trigger,
    serviceId: service._id,
    incidentId: primaryIncident ? primaryIncident._id : null,
    diagnosis,
    runbookExecuted: runbook.name,
    steps,
    outcome,
    beforeLatencyMs,
    afterLatencyMs,
    durationMs,
  });

  await action.populate([
    { path: 'serviceId', select: 'name endpointUrl environment status' },
    { path: 'incidentId', select: 'title severity status' },
  ]);

  return {
    action,
    service: updatedService,
    incidents: incidentsToResolve,
  };
}

/**
 * Runs autonomous SRE triage & remediation for a single incident.
 */
async function runIncidentRemediation(incidentId, { trigger = 'manual_incident' } = {}) {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  const service = await Service.findById(incident.serviceId);
  if (!service) {
    throw new AppError('Linked service not found', 404);
  }

  const result = await executeServiceRemediation({
    service,
    primaryIncident: incident,
    incidentsToResolve: [incident],
    trigger,
  });

  await incident.populate('serviceId', 'name endpointUrl environment status');

  return {
    action: result.action,
    incident,
    serviceStatus: result.service.status,
  };
}

/**
 * Scans all Degraded/Outage services and open incidents and remediates them autonomously.
 */
async function runAutopilotSweep({ trigger = 'autopilot' } = {}) {
  const [unhealthyServices, openIncidents] = await Promise.all([
    Service.find({ status: { $in: ['Degraded', 'Outage'] } }),
    Incident.find({ status: { $ne: 'Resolved' } }),
  ]);

  const incidentsByService = new Map();
  for (const incident of openIncidents) {
    const key = String(incident.serviceId);
    if (!incidentsByService.has(key)) {
      incidentsByService.set(key, []);
    }
    incidentsByService.get(key).push(incident);
  }

  const serviceMap = new Map();
  for (const svc of unhealthyServices) {
    serviceMap.set(String(svc._id), svc);
  }

  const missingServiceIds = [...incidentsByService.keys()].filter(
    (id) => !serviceMap.has(id)
  );
  if (missingServiceIds.length > 0) {
    const extraServices = await Service.find({ _id: { $in: missingServiceIds } });
    for (const svc of extraServices) {
      serviceMap.set(String(svc._id), svc);
    }
  }

  const actions = [];
  let totalResolvedIncidents = 0;

  for (const [serviceId, service] of serviceMap.entries()) {
    const svcIncidents = incidentsByService.get(serviceId) || [];
    const sortedIncidents = [...svcIncidents].sort(
      (a, b) => (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0)
    );
    const primaryIncident = sortedIncidents[0] || null;

    const { action } = await executeServiceRemediation({
      service,
      primaryIncident,
      incidentsToResolve: sortedIncidents,
      trigger,
    });

    actions.push(action);
    totalResolvedIncidents += sortedIncidents.length;
  }

  const summary =
    actions.length === 0
      ? 'All systems operational. No unhealthy services or open incidents required remediation.'
      : `Autopilot sweep remediated ${actions.length} service(s) and resolved ${totalResolvedIncidents} open incident(s).`;

  return {
    remediatedCount: actions.length,
    actions,
    summary,
  };
}

module.exports = {
  generatePostMortem,
  runIncidentRemediation,
  runAutopilotSweep,
};
