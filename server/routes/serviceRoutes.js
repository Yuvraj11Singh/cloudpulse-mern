const express = require('express');
const {
  getServices,
  createService,
  pingService,
  deleteService,
} = require('../controllers/serviceController');
const {
  validateObjectId,
  validateCreateService,
} = require('../middleware/validate');

const router = express.Router();

router.route('/').get(getServices).post(validateCreateService, createService);

router.post('/:id/ping', validateObjectId('id'), pingService);
router.delete('/:id', validateObjectId('id'), deleteService);

module.exports = router;
