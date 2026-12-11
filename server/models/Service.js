const mongoose = require('mongoose');

const ENVIRONMENTS = ['Production', 'Staging', 'Development'];
const SERVICE_STATUSES = ['Operational', 'Degraded', 'Outage'];

/**
 * Validates that a string is an HTTP or HTTPS URL.
 * @param {string} value
 * @returns {boolean}
 */
function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [100, 'Service name cannot exceed 100 characters'],
    },
    endpointUrl: {
      type: String,
      required: [true, 'Endpoint URL is required'],
      trim: true,
      validate: {
        validator: isValidHttpUrl,
        message: 'Endpoint URL must be a valid http or https URL',
      },
    },
    environment: {
      type: String,
      enum: {
        values: ENVIRONMENTS,
        message: `Environment must be one of: ${ENVIRONMENTS.join(', ')}`,
      },
      default: 'Production',
    },
    status: {
      type: String,
      enum: {
        values: SERVICE_STATUSES,
        message: `Status must be one of: ${SERVICE_STATUSES.join(', ')}`,
      },
      default: 'Operational',
    },
    latencyMs: {
      type: Number,
      default: 0,
      min: [0, 'Latency cannot be negative'],
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.statics.ENVIRONMENTS = ENVIRONMENTS;
serviceSchema.statics.STATUSES = SERVICE_STATUSES;

module.exports = mongoose.model('Service', serviceSchema);
module.exports.isValidHttpUrl = isValidHttpUrl;
module.exports.ENVIRONMENTS = ENVIRONMENTS;
module.exports.SERVICE_STATUSES = SERVICE_STATUSES;
