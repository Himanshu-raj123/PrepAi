const mongoose = require('mongoose');

const questionCacheSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: true,
      index: true, // index for quick subject lookups
    },
    type: {
      type: String,
      enum: ['MCQ', 'Descriptive', 'Coding', 'Debugging', 'Scenario-based'],
      required: true,
    },
    questionText: {
      type: String,
      required: true,
      unique: true, // avoid duplicate cached questions
    },
    options: [{ type: String }],
    correctOption: {
      type: String,
      default: '',
    },
    codeTemplate: {
      type: String,
      default: '',
    },
    idealAnswer: {
      type: String,
      required: true,
    },
    keyPoints: [{ type: String }],
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
  },
  {
    timestamps: true,
  }
);

const QuestionCache = mongoose.model('QuestionCache', questionCacheSchema);
module.exports = QuestionCache;
