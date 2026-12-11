const express = require('express');
const {
  getServices,
  createService,
  pingService,
  pingAllServices,
  deleteService,
} = require('../controllers/serviceController');
const {
  validateObjectId,
  validateCreateService,
} = require('../middleware/validate');

const router = express.Router();

router.route('/').get(getServices).post(validateCreateService, createService);

// Registered before /:id/ping so "ping-all" is never captured as an id.
router.post('/ping-all', pingAllServices);
router.post('/:id/ping', validateObjectId('id'), pingService);
router.delete('/:id', validateObjectId('id'), deleteService);

module.exports = router;
