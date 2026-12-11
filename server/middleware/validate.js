const mongoose = require('mongoose');
const { AppError } = require('./errorHandler');
const {
  isValidHttpUrl,
  ENVIRONMENTS,
  SERVICE_STATUSES,
} = require('../models/Service');
const {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} = require('../models/Incident');

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 */
const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return next(new AppError(`Invalid ${paramName}: "${value}"`, 400));
  }
  return next();
};

/**
 * Validates request body for POST /api/services.
 * Accepts `url` as an alias for `endpointUrl` and normalizes it onto
 * `req.body.endpointUrl` so controllers/clients have one canonical field.
 * `endpointUrl` wins when both are sent.
 */
const validateCreateService = (req, res, next) => {
  const body = req.body || {};
  const { name, environment, status } = body;
  const endpointUrl = body.endpointUrl ?? body.url;
  const errors = [];

  if (typeof name !== 'string' || !name.trim()) {
    errors.push('name is required and must be a non-empty string');
  }

  if (typeof endpointUrl !== 'string' || !endpointUrl.trim()) {
    errors.push('endpointUrl is required and must be a non-empty string');
  } else if (!isValidHttpUrl(endpointUrl.trim())) {
    errors.push('endpointUrl must be a valid http or https URL');
  } else if (req.body) {
    req.body.endpointUrl = endpointUrl.trim();
  }

  if (environment !== undefined && !ENVIRONMENTS.includes(environment)) {
    errors.push(`environment must be one of: ${ENVIRONMENTS.join(', ')}`);
  }

  if (status !== undefined && !SERVICE_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${SERVICE_STATUSES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  return next();
};

/**
 * Validates request body for POST /api/incidents.
 */
const validateCreateIncident = (req, res, next) => {
  const { serviceId, title, description, severity, status } = req.body || {};
  const errors = [];

  if (!serviceId || !mongoose.Types.ObjectId.isValid(serviceId)) {
    errors.push('serviceId is required and must be a valid ObjectId');
  }

  if (typeof title !== 'string' || !title.trim()) {
    errors.push('title is required and must be a non-empty string');
  }

  if (description !== undefined && typeof description !== 'string') {
    errors.push('description must be a string');
  }

  if (!severity || !INCIDENT_SEVERITIES.includes(severity)) {
    errors.push(`severity is required and must be one of: ${INCIDENT_SEVERITIES.join(', ')}`);
  }

  if (status !== undefined && !INCIDENT_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${INCIDENT_STATUSES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  return next();
};

/**
 * Validates request body for PATCH /api/incidents/:id/status.
 */
const validateUpdateIncidentStatus = (req, res, next) => {
  const { status } = req.body || {};

  if (!status || !INCIDENT_STATUSES.includes(status)) {
    return next(
      new AppError('Validation failed', 400, [
        `status is required and must be one of: ${INCIDENT_STATUSES.join(', ')}`,
      ])
    );
  }

  return next();
};

module.exports = {
  validateObjectId,
  validateCreateService,
  validateCreateIncident,
  validateUpdateIncidentStatus,
};
