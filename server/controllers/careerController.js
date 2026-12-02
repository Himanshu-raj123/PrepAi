const CareerAssistant = require('../models/CareerAssistant');
const Session = require('../models/Session');
const { generateCareerPlan, refineCareerPlan, generateCareerChatStream } = require('../services/aiService');
const { logActivity } = require('../utils/activityTracker');
const { sendAiErrorResponse, sendAiStreamError } = require('../utils/aiStreamErrors');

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
        projectSuggestions: planDetails.projectSuggestions || planDetails.projectIdeas || [],
        revisionSuggestions: planDetails.revisionSuggestions || '',
        personalizedAdvice: planDetails.personalizedAdvice || '',
      },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, plan });
  } catch (error) {
    console.error('❌ Career Plan Error:', error.message);
    sendAiErrorResponse(res, error, 'Career plan generation failed');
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
    previousPlan.projectSuggestions = planDetails.projectSuggestions || planDetails.projectIdeas || [];
    previousPlan.revisionSuggestions = planDetails.revisionSuggestions || '';
    previousPlan.personalizedAdvice = planDetails.personalizedAdvice || '';

    await previousPlan.save();

    res.status(200).json({ success: true, plan: previousPlan });
  } catch (error) {
    console.error('❌ Refine Career Plan Controller Error:', error.message);
    sendAiErrorResponse(res, error, 'Career plan refinement failed');
  }
};

const chatCareerController = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    const plan = await CareerAssistant.findOne({ userId: req.user._id });
    if (!plan) {
      return res.status(404).json({ success: false, message: 'Generate a career roadmap before opening chat.' });
    }

    plan.chatHistory.push({ role: 'user', content: String(message).trim() });

    const sessions = await Session.find({ userId: req.user._id });
    const historySummary = sessions.slice(-8).map(s =>
      `Role: ${String(s.jobRole || '').slice(0, 100)}; Stack: ${String(s.techStack || '').slice(0, 150)}; Score: ${s.overallScore}/10`
    ).join('\n').slice(0, 1500) || 'No mock interview history yet.';

    const stream = await generateCareerChatStream(
      req.user.name,
      historySummary,
      plan,
      plan.chatHistory
    );

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let fullResponse = '';
    for await (const chunk of stream) {
      const token = chunk.choices?.[0]?.delta?.content || '';
      if (token) {
        fullResponse += token;
        res.write(`data: ${JSON.stringify({ token })}\n\n`);
      }
    }

    if (!fullResponse.trim()) {
      throw new Error('AI returned incomplete career chat response. Please retry.');
    }

    plan.chatHistory.push({ role: 'assistant', content: fullResponse });
    await plan.save();
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    sendAiStreamError(res, error, 'Career chat failed');
  }
};

module.exports = {
  getCareerPlan,
  refineCareerPlan: refineCareerPlanController,
  chatCareer: chatCareerController,
};
