const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    filename: {
      type: String,
      required: true,
    },
    extractedText: {
      type: String,
      required: true,
    },
    jobDescription: {
      type: String,
      default: '',
    },
    atsScore: {
      type: Number,
      default: 0,
    },
    matchScore: {
      type: Number,
      default: 0,
    },
    missingKeywords: [{ type: String }],
    missingSkills: [{ type: String }],
    projectSuggestions: [{ type: String }],
    certificationSuggestions: [{ type: String }],
    summary: {
      type: String,
      default: '',
    },
    interviewReadiness: {
      type: String,
      default: '',
    },
    chatHistory: [chatMessageSchema],
  },
  {
    timestamps: true,
  }
);

const Resume = mongoose.model('Resume', resumeSchema);
module.exports = Resume;
