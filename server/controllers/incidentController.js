const Incident = require('../models/Incident');
const Service = require('../models/Service');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const OUTAGE_SEVERITIES = new Set(['High', 'Critical']);

/**
 * Derives the target Service status from all non-resolved incidents linked to it.
 * Restores the service to Operational when no open incidents remain.
 */
async function syncServiceStatusFromOpenIncidents(serviceId) {
  const openIncidents = await Incident.find({
    serviceId,
    status: { $ne: 'Resolved' },
  }).select('severity');

  let targetStatus = 'Operational';
  if (openIncidents.some((inc) => OUTAGE_SEVERITIES.has(inc.severity))) {
    targetStatus = 'Outage';
  } else if (openIncidents.length > 0) {
    targetStatus = 'Degraded';
  }

  return Service.findByIdAndUpdate(
    serviceId,
    { status: targetStatus },
    { new: true }
  );
}

/**
 * GET /api/incidents
 * Lists incidents populated with their linked service metadata.
 */
const getIncidents = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.serviceId) filter.serviceId = req.query.serviceId;
  if (req.query.severity) filter.severity = req.query.severity;
  if (req.query.status) filter.status = req.query.status;

  const incidents = await Incident.find(filter)
    .populate('serviceId', 'name endpointUrl environment status')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: incidents.length,
    data: incidents,
  });
});

/**
 * POST /api/incidents
 * Creates an incident and updates the linked Service status based on severity.
 */
const createIncident = asyncHandler(async (req, res) => {
  const { serviceId, title, description, severity, status } = req.body;

  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Linked service not found', 404);
  }

  const initialStatus = status || 'Investigating';
  const incident = await Incident.create({
    serviceId,
    title: title.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    severity,
    status: initialStatus,
    resolvedAt: initialStatus === 'Resolved' ? new Date() : null,
  });

  const updatedService = await syncServiceStatusFromOpenIncidents(serviceId);
  await incident.populate('serviceId', 'name endpointUrl environment status');

  res.status(201).json({
    success: true,
    data: incident,
    serviceStatus: updatedService ? updatedService.status : service.status,
  });
});

/**
 * PATCH /api/incidents/:id/status
 * Updates incident status, sets/clears resolvedAt, and restores Service status when resolved.
 */
const updateIncidentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  incident.status = status;
  incident.resolvedAt = status === 'Resolved' ? new Date() : null;
  await incident.save();

  const updatedService = await syncServiceStatusFromOpenIncidents(incident.serviceId);
  await incident.populate('serviceId', 'name endpointUrl environment status');

  res.json({
    success: true,
    data: incident,
    serviceStatus: updatedService ? updatedService.status : null,
  });
});

module.exports = {
  getIncidents,
  createIncident,
  updateIncidentStatus,
};
