const Session = require('../models/Session');
const QuestionCache = require('../models/QuestionCache');
const { generateQuestionsWithAnswers, evaluateAnswer } = require('../services/aiService');
const { logActivity } = require('../utils/activityTracker');
const { sendAiErrorResponse, sendAiStreamError } = require('../utils/aiStreamErrors');

/** GET /api/sessions — All sessions for logged-in user */
const getAllSessions = async (req, res) => {
  try {
    const sessions = await Session.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('-questions.answer -questions.keyPoints'); // lightweight list
    res.status(200).json({ success: true, sessions });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch sessions.' });
  }
};

/** POST /api/sessions — Create session + generate AI Q&A pairs (cached) */
const createSession = async (req, res) => {
  try {
    const { jobRole, techStack, experience, totalQuestions, description } = req.body;

    if (!jobRole || !techStack || !experience || !totalQuestions) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const count = Number(totalQuestions);
    const normalizedSubject = techStack.trim();

    // 1. Look up cached questions first to answer quickly
    console.log(`🔍 Checking Question Cache for subject "${normalizedSubject}"...`);
    let cachedQuestions = await QuestionCache.find({ 
      subject: new RegExp(`^${normalizedSubject.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, 'i') 
    }).limit(count);
    cachedQuestions = cachedQuestions.filter(q => {
      if (String(q.type).toUpperCase() !== 'MCQ') return true;
      if (q.correctOption && q.options?.includes(q.correctOption)) return true;

      const legacyAnswer = String(q.idealAnswer || '').trim().toLowerCase();
      return Array.isArray(q.options) &&
        q.options.some(option => String(option).trim().toLowerCase() === legacyAnswer);
    });

    let qaList = [];

    if (cachedQuestions.length >= count) {
      console.log(`⚡ Instant Hit! Loaded all ${count} questions from cache.`);
      qaList = cachedQuestions.map(q => ({
        type: q.type,
        questionText: q.questionText,
        options: q.options,
        correctOption: q.correctOption,
        codeTemplate: q.codeTemplate,
        idealAnswer: q.idealAnswer,
        keyPoints: q.keyPoints,
        difficulty: q.difficulty
      }));
    } else {
      const remainingCount = count - cachedQuestions.length;
      console.log(`🤖 Cached items: ${cachedQuestions.length}. Requesting remaining ${remainingCount} from AI...`);

      const newQaList = await generateQuestionsWithAnswers(jobRole, techStack, experience, remainingCount);

      // Cache newly generated questions for subsequent requests
      const cacheDocs = newQaList.map(item => ({
        subject: normalizedSubject,
        type: item.type,
        questionText: item.questionText,
        options: item.options,
        correctOption: item.correctOption,
        codeTemplate: item.codeTemplate,
        idealAnswer: item.idealAnswer,
        keyPoints: item.keyPoints,
        difficulty: item.difficulty
      }));

      try {
        await QuestionCache.insertMany(cacheDocs, { ordered: false });
      } catch (err) {
        // Ignore duplicate key errors if some questions are generated twice
      }

      qaList = [
        ...cachedQuestions.map(q => ({
          type: q.type,
          questionText: q.questionText,
          options: q.options,
          correctOption: q.correctOption,
          codeTemplate: q.codeTemplate,
          idealAnswer: q.idealAnswer,
          keyPoints: q.keyPoints,
          difficulty: q.difficulty
        })),
        ...newQaList
      ];
    }

    const session = await Session.create({
      userId: req.user._id,
      jobRole,
      techStack,
      experience,
      description: description || '',
      totalQuestions: count,
      status: 'pending',
      questions: qaList,
    });

    // Log Activity
    await logActivity(req.user._id, 'interview_creation', `Created interview: ${jobRole} (${count} questions)`);

    res.status(201).json({ success: true, session });
  } catch (error) {
    console.error('❌ Create Session Error:', error.message);
    sendAiErrorResponse(res, error, 'Create interview session failed');
  }
};

/** GET /api/sessions/:id — Single session with all Q&A */
const getSessionById = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    if (session.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    res.status(200).json({ success: true, session });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch session.' });
  }
};

/** DELETE /api/sessions/:id */
const deleteSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    if (session.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    
    await Session.findByIdAndDelete(req.params.id);
    await logActivity(req.user._id, 'logout', `Deleted interview session: ${session.jobRole}`);

    res.status(200).json({ success: true, message: 'Session deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete session.' });
  }
};

/** PATCH /api/sessions/:id/questions/:qIndex/pin — Toggle pin on a question */
const togglePin = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    if (session.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized.' });

    const idx = parseInt(req.params.qIndex);
    if (isNaN(idx) || idx >= session.questions.length)
      return res.status(400).json({ success: false, message: 'Invalid question index.' });

    session.questions[idx].isPinned = !session.questions[idx].isPinned;
    await session.save();

    res.status(200).json({ success: true, isPinned: session.questions[idx].isPinned });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to toggle pin.' });
  }
};

/** POST /api/sessions/:id/questions/:qIndex/chat — Follow-up Chat */
const handleQuestionChat = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    if (session.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized.' });

    const idx = parseInt(req.params.qIndex);
    if (isNaN(idx) || idx >= session.questions.length)
      return res.status(400).json({ success: false, message: 'Invalid question index.' });

    const { message } = req.body;
    const questionItem = session.questions[idx];

    if (!questionItem.aiChat) {
      questionItem.aiChat = [];
    }

    if (message) {
      questionItem.aiChat.push({ role: 'user', content: message });
    } else if (questionItem.aiChat.length === 0) {
      questionItem.aiChat.push({
        role: 'user',
        content: 'Please provide a highly detailed explanation for this question. Include deep dive concepts, real-world examples, and common pitfalls.'
      });
    }

    await logActivity(req.user._id, 'ai_request', `Follow up chat on session question`);
    
    const { generateFollowUpChatStream } = require('../services/aiService');
    const stream = await generateFollowUpChatStream(
      questionItem.questionText || questionItem.question,
      questionItem.idealAnswer || questionItem.answer,
      questionItem.aiChat.map(msg => ({ role: msg.role, content: msg.content }))
    );

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let fullResponse = '';
    const startTime = Date.now();
    let isFirst = true;
    let firstTokenTime = 0;

    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content || '';
      if (token) {
        if (isFirst) {
          firstTokenTime = Date.now() - startTime;
          isFirst = false;
        }
        fullResponse += token;
        res.write(`data: ${JSON.stringify({ token })}\n\n`);
      }
    }

    const duration = Date.now() - startTime;
    console.log(`[AI Streaming Log] Tutor Chat | TTFT: ${firstTokenTime}ms | Total Duration: ${duration}ms`);

    questionItem.aiChat.push({ role: 'assistant', content: fullResponse });
    await session.save();

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    sendAiStreamError(res, error, 'Interview tutor chat failed');
  }
};

/** PUT /api/sessions/:id/questions/:qIndex/submit — Submit and Grade individual answer */
const submitAnswer = async (req, res) => {
  try {
    const answer = req.body.answer ?? req.body.userAnswer;
    if (answer === undefined || String(answer).trim() === '') {
      return res.status(400).json({ success: false, message: 'Answer is required.' });
    }

    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    if (session.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized.' });

    const idx = parseInt(req.params.qIndex);
    if (isNaN(idx) || idx >= session.questions.length)
      return res.status(400).json({ success: false, message: 'Invalid question index.' });

    const qItem = session.questions[idx];

    console.log(`🤖 Evaluating candidate's answer for question ${idx + 1}...`);
    await logActivity(req.user._id, 'ai_request', `Evaluating answer for ${session.jobRole}`);

    const evaluation = await evaluateAnswer(
      qItem.questionText,
      qItem.type,
      qItem.idealAnswer,
      answer,
      qItem.codeTemplate,
      qItem.correctOption
    );

    qItem.userAnswer = answer;
    qItem.isAnswered = true;
    qItem.aiScore = evaluation.score;
    qItem.aiFeedback = {
      strengths: evaluation.strengths,
      errors: evaluation.errors,
      idealAnswer: evaluation.idealAnswer,
      suggestions: evaluation.suggestions,
    };

    const logType = (qItem.type === 'Coding' || qItem.type === 'Debugging') ? 'coding_submission' : 'question_attempt';
    await logActivity(req.user._id, logType, `Answered Q${idx + 1} of type ${qItem.type} (Score: ${evaluation.score}/10)`);

    const allAnswered = session.questions.every(q => q.isAnswered);
    if (allAnswered) {
      session.status = 'completed';
      
      let scoreSum = 0;
      let mcqCount = 0;
      let mcqScoreSum = 0;
      let codeCount = 0;
      let codeScoreSum = 0;

      session.questions.forEach(q => {
        scoreSum += q.aiScore;
        if (q.type === 'MCQ') {
          mcqCount++;
          if (q.aiScore >= 7) mcqScoreSum += 10;
        } else if (q.type === 'Coding' || q.type === 'Debugging') {
          codeCount++;
          codeScoreSum += q.aiScore;
        }
      });

      session.overallScore = Number((scoreSum / session.questions.length).toFixed(1));
      session.mcqAccuracy = mcqCount > 0 ? Math.round((mcqScoreSum / (mcqCount * 10)) * 100) : 100;
      session.codingAccuracy = codeCount > 0 ? Math.round(((codeScoreSum / codeCount) / 10) * 100) : 100;
    }

    await session.save();
    res.status(200).json({
      success: true,
      session,
      question: qItem,
      evaluation: qItem.aiFeedback,
      score: qItem.aiScore,
      overallScore: session.overallScore,
      status: session.status,
    });
  } catch (error) {
    console.error('❌ Submit Answer Error:', error.message);
    sendAiErrorResponse(res, error, 'Answer evaluation failed');
  }
};

/** PUT /api/sessions/:id/rename — Rename or edit session details */
const renameSession = async (req, res) => {
  try {
    const { jobRole, description } = req.body;
    const session = await Session.findById(req.params.id);

    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    if (session.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized.' });

    if (jobRole) session.jobRole = jobRole;
    if (description !== undefined) session.description = description;

    await session.save();
    res.status(200).json({ success: true, session });
  } catch (error) {
    console.error('❌ Rename Session Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to update session details.' });
  }
};

/** POST /api/sessions/:id/duplicate — Duplicate current session questions */
const duplicateSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);

    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    if (session.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized.' });

    const clonedQuestions = session.questions.map(q => ({
      type: q.type,
      questionText: q.questionText,
      options: q.options,
      correctOption: q.correctOption,
      codeTemplate: q.codeTemplate,
      idealAnswer: q.idealAnswer,
      keyPoints: q.keyPoints,
      difficulty: q.difficulty,
      isPinned: false,
      userAnswer: '',
      isAnswered: false,
      aiScore: 0,
      aiFeedback: {},
      aiChat: []
    }));

    const duplicated = await Session.create({
      userId: req.user._id,
      jobRole: `${session.jobRole} (Copy)`,
      techStack: session.techStack,
      experience: session.experience,
      description: session.description,
      totalQuestions: session.totalQuestions,
      status: 'pending',
      questions: clonedQuestions
    });

    await logActivity(req.user._id, 'interview_creation', `Duplicated session: ${duplicated.jobRole}`);

    res.status(201).json({ success: true, session: duplicated });
  } catch (error) {
    console.error('❌ Duplicate Session Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to duplicate session.' });
  }
};

/** PUT /api/sessions/:id/retry — Restart current session questions */
const retrySession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);

    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    if (session.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized.' });

    session.status = 'pending';
    session.overallScore = 0;
    session.mcqAccuracy = 0;
    session.codingAccuracy = 0;

    session.questions.forEach(q => {
      q.userAnswer = '';
      q.isAnswered = false;
      q.aiScore = 0;
      q.aiFeedback = {};
      q.aiChat = [];
    });

    await session.save();
    await logActivity(req.user._id, 'interview_creation', `Retried session: ${session.jobRole}`);

    res.status(200).json({ success: true, session });
  } catch (error) {
    console.error('❌ Retry Session Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to restart session.' });
  }
};
module.exports = {
  getAllSessions,
  createSession,
  getSessionById,
  deleteSession,
  togglePin,
  handleQuestionChat,
  submitAnswer,
  renameSession,
  duplicateSession,
  retrySession,
};
