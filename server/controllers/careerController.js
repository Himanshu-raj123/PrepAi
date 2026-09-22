const CareerAssistant = require('../models/CareerAssistant');
const Session = require('../models/Session');
const { generateCareerPlan, refineCareerPlan } = require('../services/aiService');
const { logActivity } = require('../utils/activityTracker');

/**
 * GET /api/career
 * Retrieves or generates the career assistant guide
 */
const getCareerPlan = async (req, res) => {
  try {
    const userId = req.user._id;
    const forceRegenerate = req.query.regenerate === 'true';

    // 1. Check cache first
    const cachedPlan = await CareerAssistant.findOne({ userId });
    if (cachedPlan && !forceRegenerate) {
      return res.status(200).json({ success: true, plan: cachedPlan });
    }

    console.log(`🤖 Generating personalized career plan for: ${req.user.name}`);

    // 2. Compile user history
    const sessions = await Session.find({ userId });
    let historySummary = `Candidate name: ${req.user.name}\n`;
    
    if (sessions.length === 0) {
      historySummary += `The candidate has not taken any mock interviews yet. Recommend starting with basic foundational roadmaps.`;
    } else {
      historySummary += `Mock Interviews Taken: ${sessions.length}\n`;
      sessions.forEach((s, idx) => {
        historySummary += `Session ${idx + 1}: Role "${s.jobRole}", Stacks "${s.techStack}", Experience "${s.experience} Years", Overall Score: ${s.overallScore}/10, Completed Questions: ${s.questions.filter(q => q.isAnswered).length}/${s.totalQuestions}\n`;
        s.questions.forEach((q, qidx) => {
          if (q.isAnswered) {
            historySummary += `  - Question: "${q.questionText}" | Type: ${q.type} | Score: ${q.aiScore}/10 | Errors Flagged: "${q.aiFeedback?.errors || 'None'}"\n`;
          }
        });
      });
    }

    // 3. Request Plan generation from AI Service
    await logActivity(userId, 'ai_request', 'AI generated career roadmap plan');
    const planDetails = await generateCareerPlan(req.user.name, historySummary);

    // 4. Update Cache in DB
    const plan = await CareerAssistant.findOneAndUpdate(
      { userId },
      {
        userId,
        studyRoadmap: planDetails.studyRoadmap || '',
        interviewRoadmap: planDetails.interviewRoadmap || '',
        weeklyLearningPlan: planDetails.weeklyLearningPlan || '',
        projectIdeas: planDetails.projectSuggestions || planDetails.projectIdeas || [],
        revisionSuggestions: planDetails.revisionSuggestions || '',
        personalizedAdvice: planDetails.personalizedAdvice || '',
      },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, plan });
  } catch (error) {
    console.error('❌ Career Plan Error:', error.message);
    res.status(500).json({ success: false, message: error.message || 'Failed to generate career assistant plans.' });
  }
};

/**
 * POST /api/career/refine
 * Refines the career assistant plans based on user requested modifications/feedback
 */
const refineCareerPlanController = async (req, res) => {
  try {
    const userId = req.user._id;
    const { feedback } = req.body;

    if (!feedback) {
      return res.status(400).json({ success: false, message: 'Feedback/modifications text is required.' });
    }

    // 1. Get the previous plan
    const previousPlan = await CareerAssistant.findOne({ userId });
    if (!previousPlan) {
      return res.status(404).json({ success: false, message: 'No existing career roadmap to modify. Please generate a roadmap first.' });
    }

    console.log(`🤖 Refining career plan for: ${req.user.name} based on feedback: "${feedback}"`);

    // 2. Compile user history
    const sessions = await Session.find({ userId });
    let historySummary = `Candidate name: ${req.user.name}\n`;
    
    if (sessions.length === 0) {
      historySummary += `The candidate has not taken any mock interviews yet.`;
    } else {
      historySummary += `Mock Interviews Taken: ${sessions.length}\n`;
      sessions.forEach((s, idx) => {
        historySummary += `Session ${idx + 1}: Role "${s.jobRole}", Stacks "${s.techStack}", Experience "${s.experience} Years", Overall Score: ${s.overallScore}/10, Completed Questions: ${s.questions.filter(q => q.isAnswered).length}/${s.totalQuestions}\n`;
        s.questions.forEach((q) => {
          if (q.isAnswered) {
            historySummary += `  - Question: "${q.questionText}" | Type: ${q.type} | Score: ${q.aiScore}/10 | Errors Flagged: "${q.aiFeedback?.errors || 'None'}"\n`;
          }
        });
      });
    }

    // 3. Call AI Service to refine plan
    await logActivity(userId, 'ai_request', `Refined career roadmap based on feedback`);
    const planDetails = await refineCareerPlan(req.user.name, historySummary, previousPlan, feedback);

    // 4. Update DB
    previousPlan.studyRoadmap = planDetails.studyRoadmap || '';
    previousPlan.interviewRoadmap = planDetails.interviewRoadmap || '';
    previousPlan.weeklyLearningPlan = planDetails.weeklyLearningPlan || '';
    previousPlan.projectIdeas = planDetails.projectSuggestions || planDetails.projectIdeas || [];
    previousPlan.revisionSuggestions = planDetails.revisionSuggestions || '';
    previousPlan.personalizedAdvice = planDetails.personalizedAdvice || '';

    await previousPlan.save();

    res.status(200).json({ success: true, plan: previousPlan });
  } catch (error) {
    console.error('❌ Refine Career Plan Controller Error:', error.message);
    res.status(500).json({ success: false, message: error.message || 'Failed to refine career assistant plans.' });
  }
};

module.exports = {
  getCareerPlan,
  refineCareerPlan: refineCareerPlanController
};
