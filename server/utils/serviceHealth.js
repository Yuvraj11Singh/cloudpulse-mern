const Incident = require('../models/Incident');
const Service = require('../models/Service');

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

module.exports = {
  OUTAGE_SEVERITIES,
  syncServiceStatusFromOpenIncidents,
};
