const path = require('path');
const dotenv = require('dotenv');
const { connectDB, disconnectDB } = require('../config/db');
const Service = require('../models/Service');
const Incident = require('../models/Incident');

/**
 * Seeds 5 cloud services and 6 incidents.
 * When force is false, only seeds if both collections are currently empty.
 * @param {{ force?: boolean }} [options]
 */
const seedDatabase = async ({ force = false } = {}) => {
  if (!force) {
    const [existingServices, existingIncidents] = await Promise.all([
      Service.countDocuments(),
      Incident.countDocuments(),
    ]);
    if (existingServices > 0 || existingIncidents > 0) {
      return {
        seeded: false,
        servicesCount: existingServices,
        incidentsCount: existingIncidents,
      };
    }
  }

  await Incident.deleteMany({});
  await Service.deleteMany({});

  const now = new Date();
  const hoursAgo = (h) => new Date(now.getTime() - h * 60 * 60 * 1000);

  const services = await Service.insertMany([
    {
      name: 'Auth & Identity Gateway',
      endpointUrl: 'https://auth.cloudpulse.internal/health',
      environment: 'Production',
      status: 'Operational',
      latencyMs: 42,
      lastCheckedAt: hoursAgo(0.1),
    },
    {
      name: 'Payment Processing API',
      endpointUrl: 'https://payments.cloudpulse.internal/v1/health',
      environment: 'Production',
      status: 'Outage',
      latencyMs: 1840,
      lastCheckedAt: hoursAgo(0.05),
    },
    {
      name: 'Notification Dispatcher',
      endpointUrl: 'https://notify.cloudpulse.internal/ping',
      environment: 'Production',
      status: 'Degraded',
      latencyMs: 385,
      lastCheckedAt: hoursAgo(0.15),
    },
    {
      name: 'Search & Indexing Engine',
      endpointUrl: 'https://search.staging.cloudpulse.internal/healthz',
      environment: 'Staging',
      status: 'Degraded',
      latencyMs: 290,
      lastCheckedAt: hoursAgo(0.25),
    },
    {
      name: 'Analytics Ingestion Worker',
      endpointUrl: 'http://localhost:8090/health',
      environment: 'Development',
      status: 'Operational',
      latencyMs: 18,
      lastCheckedAt: hoursAgo(0.5),
    },
  ]);

  const [authSvc, paymentSvc, notifySvc, searchSvc, analyticsSvc] = services;

  const incidents = await Incident.insertMany([
    {
      serviceId: paymentSvc._id,
      title: 'Stripe webhook signature verification timeouts',
      description:
        'Upstream payment gateway calls are timing out after 1500ms causing checkout failures across EU-West.',
      severity: 'Critical',
      status: 'Investigating',
      resolvedAt: null,
    },
    {
      serviceId: notifySvc._id,
      title: 'Elevated SMTP relay queue latency',
      description:
        'Transactional email delivery is delayed by 3-5 minutes due to connection pool saturation.',
      severity: 'Medium',
      status: 'Identified',
      resolvedAt: null,
    },
    {
      serviceId: searchSvc._id,
      title: 'Staging cluster replica shard rebalance slowdown',
      description:
        'Index queries showing elevated p95 latency during automated staging shard rebalancing.',
      severity: 'Low',
      status: 'Monitoring',
      resolvedAt: null,
    },
    {
      serviceId: paymentSvc._id,
      title: 'Redis idempotency cache eviction spike',
      description:
        'Memory pressure triggered premature key evictions; cluster scaled and cache hit rate stabilized.',
      severity: 'High',
      status: 'Resolved',
      resolvedAt: hoursAgo(6),
    },
    {
      serviceId: authSvc._id,
      title: 'JWKS key rotation propagation delay',
      description:
        'Edge cache TTL caused brief token validation warnings for 2 minutes following scheduled key rotation.',
      severity: 'Low',
      status: 'Resolved',
      resolvedAt: hoursAgo(18),
    },
    {
      serviceId: analyticsSvc._id,
      title: 'Kafka consumer group rebalance loop',
      description:
        'Misconfigured heartbeat interval in local dev broker triggered repeated partition rebalances.',
      severity: 'Medium',
      status: 'Resolved',
      resolvedAt: hoursAgo(32),
    },
  ]);

  console.log(
    `Seeded ${services.length} services and ${incidents.length} incidents successfully.`
  );

  return {
    seeded: true,
    servicesCount: services.length,
    incidentsCount: incidents.length,
  };
};

if (require.main === module) {
  dotenv.config({ path: path.resolve(__dirname, '../.env') });

  connectDB()
    .then(() => seedDatabase({ force: true }))
    .then(async () => {
      await disconnectDB();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Database seed failed:', err);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}

module.exports = {
  seedDatabase,
};
