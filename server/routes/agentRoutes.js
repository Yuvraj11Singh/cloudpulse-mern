const express = require('express');
const {
  getAgentLogs,
  triggerAutopilot,
  remediateIncident,
} = require('../controllers/agentController');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.get('/logs', getAgentLogs);
router.post('/autopilot', triggerAutopilot);
router.post('/remediate/:incidentId', validateObjectId('incidentId'), remediateIncident);

module.exports = router;
