const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    event: {
      type: String,
      required: true,
      enum: [
        'login',
        'logout',
        'dashboard_visit',
        'interview_creation',
        'question_attempt',
        'coding_submission',
        'resume_upload',
        'profile_update',
        'ai_request',
      ],
    },
    details: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // only log timestamp on creation
  }
);

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
module.exports = ActivityLog;
