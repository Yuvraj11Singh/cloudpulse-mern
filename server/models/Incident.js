const mongoose = require('mongoose');

const INCIDENT_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const INCIDENT_STATUSES = ['Investigating', 'Identified', 'Monitoring', 'Resolved'];

const postMortemSchema = new mongoose.Schema(
  {
    rootCause: {
      type: String,
      trim: true,
    },
    impactSummary: {
      type: String,
      trim: true,
    },
    remediationSteps: {
      type: [String],
      default: [],
    },
    preventionAction: {
      type: String,
      trim: true,
    },
    generatedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Linked serviceId is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      maxlength: [150, 'Incident title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    severity: {
      type: String,
      required: [true, 'Incident severity is required'],
      enum: {
        values: INCIDENT_SEVERITIES,
        message: `Severity must be one of: ${INCIDENT_SEVERITIES.join(', ')}`,
      },
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: `Status must be one of: ${INCIDENT_STATUSES.join(', ')}`,
      },
      default: 'Investigating',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    postMortem: {
      type: postMortemSchema,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

incidentSchema.statics.SEVERITIES = INCIDENT_SEVERITIES;
incidentSchema.statics.STATUSES = INCIDENT_STATUSES;

module.exports = mongoose.model('Incident', incidentSchema);
module.exports.INCIDENT_SEVERITIES = INCIDENT_SEVERITIES;
module.exports.INCIDENT_STATUSES = INCIDENT_STATUSES;
