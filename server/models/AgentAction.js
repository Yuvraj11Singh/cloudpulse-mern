const mongoose = require('mongoose');

const AGENT_TRIGGERS = ['autopilot', 'manual_incident', 'scheduled'];
const AGENT_PHASES = ['Inspect', 'Diagnose', 'Remediate', 'Verify'];
const AGENT_OUTCOMES = ['Resolved', 'Mitigated', 'Escalated'];

const agentStepSchema = new mongoose.Schema(
  {
    phase: {
      type: String,
      enum: {
        values: AGENT_PHASES,
        message: `Step phase must be one of: ${AGENT_PHASES.join(', ')}`,
      },
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const agentActionSchema = new mongoose.Schema(
  {
    runId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    trigger: {
      type: String,
      enum: {
        values: AGENT_TRIGGERS,
        message: `Trigger must be one of: ${AGENT_TRIGGERS.join(', ')}`,
      },
      required: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      default: null,
      index: true,
    },
    diagnosis: {
      type: String,
      required: true,
      trim: true,
    },
    runbookExecuted: {
      type: String,
      required: true,
      trim: true,
    },
    steps: {
      type: [agentStepSchema],
      default: [],
    },
    outcome: {
      type: String,
      enum: {
        values: AGENT_OUTCOMES,
        message: `Outcome must be one of: ${AGENT_OUTCOMES.join(', ')}`,
      },
      required: true,
    },
    beforeLatencyMs: {
      type: Number,
      default: 0,
      min: 0,
    },
    afterLatencyMs: {
      type: Number,
      default: 0,
      min: 0,
    },
    durationMs: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

agentActionSchema.statics.TRIGGERS = AGENT_TRIGGERS;
agentActionSchema.statics.PHASES = AGENT_PHASES;
agentActionSchema.statics.OUTCOMES = AGENT_OUTCOMES;

module.exports = mongoose.model('AgentAction', agentActionSchema);
module.exports.AGENT_TRIGGERS = AGENT_TRIGGERS;
module.exports.AGENT_PHASES = AGENT_PHASES;
module.exports.AGENT_OUTCOMES = AGENT_OUTCOMES;
