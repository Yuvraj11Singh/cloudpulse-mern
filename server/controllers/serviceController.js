const Service = require('../models/Service');
const Incident = require('../models/Incident');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

/**
 * Generates a simulated health check result with realistic latency and status.
 */
function simulateHealthCheck() {
  const roll = Math.random();
  if (roll < 0.8) {
    return {
      status: 'Operational',
      latencyMs: Math.floor(20 + Math.random() * 160),
    };
  }
  if (roll < 0.95) {
    return {
      status: 'Degraded',
      latencyMs: Math.floor(250 + Math.random() * 450),
    };
  }
  return {
    status: 'Outage',
    latencyMs: Math.floor(1200 + Math.random() * 1300),
  };
}

/**
 * GET /api/services
 * Lists all monitored microservices with optional environment/status filtering.
 */
const getServices = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.environment) filter.environment = req.query.environment;
  if (req.query.status) filter.status = req.query.status;

  const services = await Service.find(filter).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: services.length,
    data: services,
  });
});

/**
 * POST /api/services
 * Creates a new monitored microservice.
 */
const createService = asyncHandler(async (req, res) => {
  const { name, endpointUrl, environment, status } = req.body;

  const service = await Service.create({
    name: name.trim(),
    endpointUrl: endpointUrl.trim(),
    ...(environment !== undefined && { environment }),
    ...(status !== undefined && { status }),
  });

  res.status(201).json({
    success: true,
    data: service,
  });
});

/**
 * Applies a simulated health check to a service document, persists it,
 * and returns the ping details. Shared by the single and bulk ping paths.
 */
async function applySimulatedPing(service) {
  const { status, latencyMs } = simulateHealthCheck();
  const checkedAt = new Date();

  service.status = status;
  service.latencyMs = latencyMs;
  service.lastCheckedAt = checkedAt;
  await service.save();

  return { status, latencyMs, checkedAt };
}

/**
 * POST /api/services/:id/ping
 * Simulates an endpoint health check and updates latencyMs, lastCheckedAt, and status.
 */
const pingService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found', 404);
  }

  const ping = await applySimulatedPing(service);

  res.json({
    success: true,
    data: service,
    ping,
  });
});

/**
 * POST /api/services/ping-all
 * Runs a simulated health check on every registered service concurrently
 * and returns the full updated service list (same order as GET /).
 */
const pingAllServices = asyncHandler(async (req, res) => {
  const services = await Service.find({}).sort({ createdAt: -1 });

  await Promise.all(services.map((service) => applySimulatedPing(service)));

  res.json({
    success: true,
    count: services.length,
    data: services,
    checkedAt: new Date(),
  });
});

/**
 * DELETE /api/services/:id
 * Deletes a service and cascade-deletes all linked incidents.
 */
const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found', 404);
  }

  const deleteResult = await Incident.deleteMany({ serviceId: service._id });
  await service.deleteOne();

  res.json({
    success: true,
    message: 'Service and linked incidents deleted',
    deletedIncidentsCount: deleteResult.deletedCount,
    data: service,
  });
});

module.exports = {
  getServices,
  createService,
  pingService,
  pingAllServices,
  deleteService,
};
