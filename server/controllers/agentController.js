const AgentAction = require('../models/AgentAction');
const { asyncHandler } = require('../middleware/errorHandler');
const {
  runAutopilotSweep,
  runIncidentRemediation,
} = require('../utils/sreAgent');

/**
 * GET /api/agent/logs
 * Returns recent autonomous SRE AgentAction records sorted newest-first.
 */
const getAgentLogs = asyncHandler(async (req, res) => {
  const rawLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 50;

  const logs = await AgentAction.find({})
    .populate('serviceId', 'name endpointUrl environment status')
    .populate('incidentId', 'title severity status')
    .sort({ createdAt: -1 })
    .limit(limit);

  res.json({
    success: true,
    count: logs.length,
    data: logs,
  });
});

/**
 * POST /api/agent/autopilot
 * Scans all unhealthy services and open incidents and executes autonomous remediation.
 */
const triggerAutopilot = asyncHandler(async (req, res) => {
  const trigger = req.body?.trigger === 'scheduled' ? 'scheduled' : 'autopilot';
  const result = await runAutopilotSweep({ trigger });

  res.json({
    success: true,
    remediatedCount: result.remediatedCount,
    actions: result.actions,
    summary: result.summary,
  });
});

/**
 * POST /api/agent/remediate/:incidentId
 * Runs single-incident autonomous SRE triage and remediation.
 */
const remediateIncident = asyncHandler(async (req, res) => {
  const result = await runIncidentRemediation(req.params.incidentId);

  res.json({
    success: true,
    action: result.action,
    incident: result.incident,
    serviceStatus: result.serviceStatus,
  });
});

module.exports = {
  getAgentLogs,
  triggerAutopilot,
  remediateIncident,
};
