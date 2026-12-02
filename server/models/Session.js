const mongoose = require('mongoose');

// Schema for detailed AI evaluation feedback
const aiFeedbackSchema = new mongoose.Schema({
  strengths: { type: String, default: '' },
  errors: { type: String, default: '' },
  idealAnswer: { type: String, default: '' },
  suggestions: { type: String, default: '' },
});

// Each Q&A item inside a session
const questionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['MCQ', 'Descriptive', 'Coding', 'Debugging', 'Scenario-based'],
    required: true,
  },
  questionText: { type: String, required: true },
  options: [{ type: String }], // Only populated for MCQ
  correctOption: { type: String, default: '' },
  codeTemplate: { type: String, default: '' }, // For Coding / Debugging workspace
  idealAnswer: { type: String, default: '' },
  userAnswer: { type: String, default: '' },
  isAnswered: { type: Boolean, default: false },
  aiScore: { type: Number, default: 0 }, // 0 to 10
  aiFeedback: { type: aiFeedbackSchema, default: () => ({}) },
  keyPoints: [{ type: String }],
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  isPinned: { type: Boolean, default: false },
  aiChat: [
    {
      role: { type: String, enum: ['user', 'assistant', 'system'] },
      content: { type: String }
    }
  ],
});

// Main session schema
const sessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    jobRole: { type: String, required: true, trim: true },
    techStack: { type: String, required: true, trim: true },
    experience: { type: String, required: true },
    description: { type: String, default: '' },
    totalQuestions: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    overallScore: { type: Number, default: 0 },
    mcqAccuracy: { type: Number, default: 0 }, // 0-100% accuracy for MCQs
    codingAccuracy: { type: Number, default: 0 }, // 0-100% accuracy for Coding/Debugging
    questions: [questionSchema],
  },
  { timestamps: true }
);

const Session = mongoose.model('Session', sessionSchema);
module.exports = Session;
