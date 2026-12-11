const Incident = require('../models/Incident');
const Service = require('../models/Service');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { syncServiceStatusFromOpenIncidents } = require('../utils/serviceHealth');
const { generatePostMortem } = require('../utils/sreAgent');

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
  const resolvedAt = initialStatus === 'Resolved' ? new Date() : null;

  const incident = new Incident({
    serviceId,
    title: title.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    severity,
    status: initialStatus,
    resolvedAt,
  });

  if (initialStatus === 'Resolved') {
    incident.postMortem = generatePostMortem(incident, service, { resolvedAt });
  }

  await incident.save();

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
 * Updates incident status, sets/clears resolvedAt, generates postMortem on Resolved,
 * and restores Service status when no other open incidents remain.
 */
const updateIncidentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  incident.status = status;
  if (status === 'Resolved') {
    const resolvedAt = incident.resolvedAt || new Date();
    incident.resolvedAt = resolvedAt;
    if (!incident.postMortem || !incident.postMortem.generatedAt) {
      const linkedService = await Service.findById(incident.serviceId);
      incident.postMortem = generatePostMortem(incident, linkedService, {
        resolvedAt,
      });
    }
  } else {
    incident.resolvedAt = null;
  }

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
  syncServiceStatusFromOpenIncidents,
};
