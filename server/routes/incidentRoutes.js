const express = require('express');
const {
  getIncidents,
  createIncident,
  updateIncidentStatus,
} = require('../controllers/incidentController');
const {
  validateObjectId,
  validateCreateIncident,
  validateUpdateIncidentStatus,
} = require('../middleware/validate');

const router = express.Router();

router.route('/').get(getIncidents).post(validateCreateIncident, createIncident);

router.patch(
  '/:id/status',
  validateObjectId('id'),
  validateUpdateIncidentStatus,
  updateIncidentStatus
);

module.exports = router;
