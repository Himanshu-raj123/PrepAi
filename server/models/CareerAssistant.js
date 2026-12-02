const mongoose = require('mongoose');

const careerAssistantSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // Only one cached assistant guide per user
    },
    studyRoadmap: {
      type: String,
      default: '',
    },
    interviewRoadmap: {
      type: String,
      default: '',
    },
    weeklyLearningPlan: {
      type: String,
      default: '',
    },
    projectIdeas: [{ type: String }],
    projectSuggestions: [{ type: String }],
    revisionSuggestions: {
      type: String,
      default: '',
    },
    personalizedAdvice: {
      type: String,
      default: '',
    },
    chatHistory: [
      {
        role: { type: String, enum: ['user', 'assistant', 'system'], default: 'user' },
        content: { type: String, default: '' },
      }
    ],
  },
  {
    timestamps: true,
  }
);

const CareerAssistant = mongoose.model('CareerAssistant', careerAssistantSchema);
module.exports = CareerAssistant;
