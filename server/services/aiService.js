const Groq = require('groq-sdk');
const https = require('https');
const crypto = require('crypto');
const fs = require('fs');
const tls = require('tls');

const groqCaPath = process.env.GROQ_CA_CERT_PATH?.trim();
const groqCaCertificates = groqCaPath
  ? [...tls.rootCertificates, fs.readFileSync(groqCaPath)]
  : undefined;

// 1. Keep-Alive Connection Agent for Socket Reuse
const keepAliveAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 64,
  keepAliveMsecs: 1000,
  ...(groqCaCertificates ? { ca: groqCaCertificates } : {}),
});

const positiveIntegerFromEnv = (value, fallback) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};
const nonNegativeIntegerFromEnv = (value, fallback) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
};

// Initialize Groq client with connection agent, retries and timeout optimizations
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: nonNegativeIntegerFromEnv(process.env.GROQ_MAX_RETRIES, 2),
  timeout: positiveIntegerFromEnv(process.env.GROQ_TIMEOUT_MS, 60000),
  httpAgent: keepAliveAgent,
});

// 2. Simple In-Memory Cache (TTL based)
class MemoryCache {
  constructor() {
    this.cache = new Map();
  }
  get(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return null;
    }
    return entry.value;
  }
  set(key, value, ttlMs = 300000) { // Default TTL: 5 minutes
    this.cache.set(key, { value, expiry: Date.now() + ttlMs });
  }
}
const aiCache = new MemoryCache();
const cacheKeyFor = (prefix, ...values) =>
  `${prefix}:${crypto.createHash('sha256').update(JSON.stringify(values)).digest('hex')}`;

// 3. Model Constants & Selection Logic
const FAST_MODEL = process.env.GROQ_FAST_MODEL || 'openai/gpt-oss-20b';
const COMPLEX_MODEL = process.env.GROQ_COMPLEX_MODEL || 'openai/gpt-oss-120b';

/**
 * Automatically routes simple tasks to Llama 8B and complex tasks to Llama 70B
 */
const selectModel = (taskType, contextText = '') => {
  const text = contextText.toLowerCase();
  const isComplex =
    taskType === 'complex' ||
    text.includes('system design') ||
    text.includes('architecture') ||
    text.includes('debugging') ||
    text.includes('refactor') ||
    text.includes('senior');
  return isComplex ? COMPLEX_MODEL : FAST_MODEL;
};

// 4. Payload Size Reduction: Prunes & Summarizes Chat History
const pruneChatHistory = (chatHistory, maxMessages = 6) => {
  if (!chatHistory || chatHistory.length === 0) return [];
  
  // Exclude system message, we define our own optimized system prompt
  const filtered = chatHistory.filter(msg => msg.role !== 'system');
  if (filtered.length <= maxMessages) return filtered;

  const recent = filtered.slice(-maxMessages);
  const older = filtered.slice(0, filtered.length - maxMessages);
  
  // Summarize older history into a single compact context prompt
  const summaryText = older
    .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content.slice(0, 100)}...`)
    .join('\n');

  return [
    { role: 'system', content: `Summary of previous discussion:\n${summaryText}` },
    ...recent
  ];
};

// 5. Latency & Token Usage Logging Helper
const logAiMetrics = (model, start, firstToken = 0, isStream = false, usage = null) => {
  const duration = Date.now() - start;
  const metricsStr = `[AI Latency LOG] Model: ${model} | Stream: ${isStream} | Total Duration: ${duration}ms` +
    (firstToken ? ` | TTFT: ${firstToken}ms` : '') +
    (usage ? ` | Input Tokens: ${usage.prompt_tokens} | Output Tokens: ${usage.completion_tokens}` : '');
  console.log(metricsStr);
};

/**
 * Safely parses JSON from AI responses, stripping markdown wrappers
 */
const safeParseJSON = (text) => {
  try {
    let cleaned = text.trim();
    cleaned = cleaned.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    
    if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
      cleaned = cleaned.substring(firstBracket, lastBracket + 1);
    } else if (firstBrace !== -1) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }

    let inString = false;
    let escaped = false;
    let chars = [];
    for (let i = 0; i < cleaned.length; i++) {
      const c = cleaned[i];
      if (c === '"' && !escaped) {
        inString = !inString;
      }
      if (inString && (c === '\n' || c === '\r')) {
        chars.push('\\n');
      } else {
        chars.push(c);
      }
      if (c === '\\' && !escaped) {
        escaped = true;
      } else {
        escaped = false;
      }
    }
    cleaned = chars.join('');

    return JSON.parse(cleaned);
  } catch (error) {
    console.error('❌ JSON Parse Error:', error.message, 'Original text:', text);
    throw new Error('AI response parsing failed. Please try again.');
  }
};

/**
 * Generate a mixture of questions: MCQ, Descriptive, Coding, Debugging, Scenario-based
 */
const generateQuestionsWithAnswers = async (role, stack, experience, count) => {
  const start = Date.now();
  const model = (experience === '5+' || stack.toLowerCase().includes('design') || stack.toLowerCase().includes('architecture'))
    ? COMPLEX_MODEL
    : FAST_MODEL;

  const prompt = `You are a technical interviewer. Generate exactly ${count} interview questions for candidate with ${experience} yrs exp in ${role}.
Focus: ${stack}.
Return ONLY a raw JSON array.
Structure:
[{
  "type": "MCQ" | "Descriptive" | "Coding" | "Debugging" | "Scenario-based",
  "questionText": "Question detail.",
  "options": ["Opt A", "Opt B", "Opt C", "Opt D"], // MCQ only, else empty
  "correctOption": "Exact text of the correct MCQ option; otherwise empty.",
  "codeTemplate": "Initial code.", // Coding/Debugging only, else empty
  "idealAnswer": "Explanation of the correct answer or ideal solution.",
  "difficulty": "Easy" | "Medium" | "Hard",
  "keyPoints": ["Point 1", "Point 2"]
}]
For each MCQ, correctOption MUST exactly match one item in options. Generate exactly ${count} objects.`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'Respond only as a raw JSON array of technical questions.' },
        { role: 'user', content: prompt }
      ],
      model: model,
      temperature: 0.7,
      max_tokens: Math.max(2000, 500 * count),
    });

    const text = completion.choices[0]?.message?.content || '';
    logAiMetrics(model, start, 0, false, completion.usage);
    const qaList = safeParseJSON(text);

    if (!Array.isArray(qaList)) {
      throw new Error('AI did not return a valid JSON array');
    }
    if (qaList.length !== count) {
      throw new Error(`AI returned ${qaList.length} questions; expected ${count}. Please retry.`);
    }

    return qaList.map((item, i) => {
      const type = ['MCQ', 'Descriptive', 'Coding', 'Debugging', 'Scenario-based'].includes(item.type)
        ? item.type
        : 'Descriptive';
      const options = Array.isArray(item.options) ? item.options : [];
      const correctOption = typeof item.correctOption === 'string' ? item.correctOption.trim() : '';

      if (!item.questionText || !item.idealAnswer) {
        throw new Error(`AI returned incomplete content for question ${i + 1}. Please retry.`);
      }
      if (type === 'MCQ' && (!options.length || !options.includes(correctOption))) {
        throw new Error(`AI returned an invalid correct option for question ${i + 1}. Please retry.`);
      }

      return {
        type,
        questionText: item.questionText,
        options,
        correctOption,
        codeTemplate: item.codeTemplate || '',
        idealAnswer: item.idealAnswer,
        keyPoints: Array.isArray(item.keyPoints) ? item.keyPoints : [],
        difficulty: ['Easy', 'Medium', 'Hard'].includes(item.difficulty) ? item.difficulty : 'Medium',
      };
    });
  } catch (error) {
    console.error('❌ generateQuestionsWithAnswers Error:', error.message);
    throw error;
  }
};

/**
 * Evaluate candidate's answer and score it (0-10)
 */
const evaluateAnswer = async (questionText, questionType, idealAnswer, userAnswer, codeTemplate = '', correctOption = '') => {
  const start = Date.now();
  const cacheKey = cacheKeyFor('eval', questionText, questionType, idealAnswer, userAnswer, codeTemplate, correctOption);
  const cached = aiCache.get(cacheKey);
  
  if (cached) {
    console.log('⚡ Returning cached evaluation (latency <1ms)');
    return cached;
  }

  // Local evaluation optimization for MCQs - bypasses LLM call entirely
  if (questionType === 'MCQ') {
    const expectedOption = (correctOption || idealAnswer).trim().toLowerCase();
    const selectedOption = userAnswer.trim().toLowerCase();
    const isCorrect = selectedOption === expectedOption;
    const score = isCorrect ? 10.0 : 0.0;
    const result = {
      score,
      strengths: isCorrect ? 'Correct option selected.' : 'Incorrect option selected.',
      errors: isCorrect ? 'None.' : `Selected: "${userAnswer}". Correct option: "${correctOption || idealAnswer}".`,
      suggestions: isCorrect ? 'Perfect score!' : 'Review the concept material.',
      idealAnswer,
    };
    aiCache.set(cacheKey, result, 3600 * 1000); // 1 hour cache
    return result;
  }

  const model = selectModel('simple', questionText + ' ' + userAnswer);
  const prompt = `Evaluate the candidate's answer fairly against the question, expected answer, and key criteria. Award credit for correct equivalent explanations even when wording differs. Do not penalize harmless wording differences. Do not invent missing facts.
Question Type: ${questionType}
Question: "${questionText}"
${codeTemplate ? `Code Template:\n${codeTemplate}\n` : ''}
Expected Answer: "${idealAnswer}"
Candidate Answer:
${userAnswer}

Scoring rubric:
- 9–10: Correct, complete, technically accurate; only minor omissions.
- 7–8.9: Mostly correct with one meaningful omission or minor issue.
- 5–6.9: Partially correct; important gaps or unclear reasoning.
- 3–4.9: Limited relevant understanding; major inaccuracies.
- 0–2.9: Incorrect, irrelevant, or no demonstrated understanding.
For code, assess correctness, edge cases, and the requested language/approach.

Return ONLY JSON:
{
  "score": 0.0 to 10.0,
  "strengths": "Strengths (1-2 sentences).",
  "errors": "Gaps/errors (1-2 sentences).",
  "suggestions": "Suggestions (1-2 sentences)."
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'Respond only in raw JSON format.' },
        { role: 'user', content: prompt }
      ],
      model: model,
      temperature: 0.2,
      max_tokens: 1200,
    });

    const text = completion.choices[0]?.message?.content || '';
    logAiMetrics(model, start, 0, false, completion.usage);
    const feedback = safeParseJSON(text);

    const numericScore = Number(feedback.score);
    if (!Number.isFinite(numericScore) ||
      typeof feedback.strengths !== 'string' ||
      typeof feedback.errors !== 'string' ||
      typeof feedback.suggestions !== 'string') {
      throw new Error('AI returned incomplete evaluation feedback. Please retry.');
    }
    const result = {
      score: Math.max(0, Math.min(10, numericScore)),
      strengths: feedback.strengths,
      errors: feedback.errors,
      suggestions: feedback.suggestions,
      idealAnswer: idealAnswer,
    };
    
    aiCache.set(cacheKey, result, 1800 * 1000); // 30 minutes cache
    return result;
  } catch (error) {
    console.error('❌ evaluateAnswer Error:', error.message);
    throw error;
  }
};

/**
 * Extract resume features and perform ATS scoring
 */
const analyzeResume = async (resumeText, jobDescription = '') => {
  const start = Date.now();
  const cacheKey = cacheKeyFor('resume', resumeText, jobDescription);
  const cached = aiCache.get(cacheKey);

  if (cached) {
    console.log('⚡ Returning cached resume analysis (latency <1ms)');
    return cached;
  }

  const model = COMPLEX_MODEL;
  const prompt = `Analyze resume text below against target JD: "${jobDescription || 'Technical Role'}"
Resume text:
${resumeText}

Return ONLY JSON:
{
  "atsScore": 0 to 100,
  "matchScore": 0 to 100,
  "missingKeywords": ["keyword1"],
  "missingSkills": ["skill1"],
  "projectSuggestions": ["project1"],
  "certificationSuggestions": ["cert1"],
  "summary": "Concise summary (2-3 sentences).",
  "interviewReadiness": "Constructive evaluation (2 sentences)."
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'Respond only in raw JSON format.' },
        { role: 'user', content: prompt }
      ],
      model: model,
      temperature: 0.4,
      max_tokens: 2000,
    });

    const text = completion.choices[0]?.message?.content || '';
    logAiMetrics(model, start, 0, false, completion.usage);
    const feedback = safeParseJSON(text);
    aiCache.set(cacheKey, feedback, 3600 * 1000); // 1 hour cache
    return feedback;
  } catch (error) {
    console.error('❌ analyzeResume Error:', error.message);
    throw error;
  }
};

/**
 * Handle conversational AI tutor locked onto resume context (Streaming + Non-Streaming fallback)
 */
const generateResumeFollowUpStream = async (resumeText, chatHistory) => {
  const lastUserMsg = chatHistory[chatHistory.length - 1]?.content || '';
  const model = COMPLEX_MODEL;
  const optimizedHistory = pruneChatHistory(chatHistory);

  const systemPrompt = `You are a career consultant. Answer questions based only on this resume text.
Resume Context:
${resumeText}
Be concise and clear.`;

  return await groq.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      ...optimizedHistory
    ],
    model: model,
    temperature: 0.5,
    max_tokens: 1000,
    stream: true,
  });
};

const generateResumeFollowUp = async (resumeText, chatHistory) => {
  const start = Date.now();
  try {
    const stream = await generateResumeFollowUpStream(resumeText, chatHistory);
    let text = '';
    let isFirst = true;
    let firstTokenTime = 0;
    
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        if (isFirst) {
          firstTokenTime = Date.now() - start;
          isFirst = false;
        }
        text += content;
      }
    }
    logAiMetrics(selectModel('simple'), start, firstTokenTime, true);
    return text || 'Could not process query.';
  } catch (error) {
    console.error('❌ generateResumeFollowUp Error:', error.message);
    throw error;
  }
};

/**
 * Generate a follow-up chat response for an interview question (Streaming + Non-Streaming fallback)
 */
const generateFollowUpChatStream = async (question, answer, chatHistory) => {
  const lastUserMsg = chatHistory[chatHistory.length - 1]?.content || '';
  const model = selectModel('simple', lastUserMsg);
  const optimizedHistory = pruneChatHistory(chatHistory);

  const systemPrompt = `You are a technical interviewer and educator.
Original Question: "${question}"
Original Ideal Answer: "${answer}"
Act as a tutoring coach. Keep responses focused, brief, and accurate. Use markdown for code formatting.`;

  return await groq.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      ...optimizedHistory
    ],
    model: model,
    temperature: 0.5,
    max_tokens: 1000,
    stream: true,
  });
};

const generateFollowUpChat = async (question, answer, chatHistory) => {
  const start = Date.now();
  try {
    const stream = await generateFollowUpChatStream(question, answer, chatHistory);
    let text = '';
    let isFirst = true;
    let firstTokenTime = 0;

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        if (isFirst) {
          firstTokenTime = Date.now() - start;
          isFirst = false;
        }
        text += content;
      }
    }
    logAiMetrics(selectModel('simple'), start, firstTokenTime, true);
    return text || 'Could not generate a response.';
  } catch (error) {
    console.error('❌ generateFollowUpChat Error:', error.message);
    throw error;
  }
};

/**
 * Generate career roadmaps based on user profile and history
 */
const generateCareerPlan = async (userName, historySummary) => {
  const start = Date.now();
  const cacheKey = cacheKeyFor('career', userName, historySummary);
  const cached = aiCache.get(cacheKey);

  if (cached) {
    console.log('⚡ Returning cached career plan (latency <1ms)');
    return cached;
  }

  const model = COMPLEX_MODEL;
  const prompt = `You are a career planner. Create a learning roadmap and advice for ${userName}.
History summary:
${historySummary}

Return ONLY JSON:
{
  "studyRoadmap": "Markdown-formatted milestones and timelines.",
  "interviewRoadmap": "Markdown-formatted interview roadmap.",
  "weeklyLearningPlan": "Markdown-formatted 7-day schedule calendar.",
  "projectSuggestions": ["project 1 with stacks"],
  "revisionSuggestions": "Topics to revise.",
  "personalizedAdvice": "General coaching advice."
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'Respond only in raw JSON format.' },
        { role: 'user', content: prompt }
      ],
      model: model,
      temperature: 0.5,
      max_tokens: 3000,
    });

    const text = completion.choices[0]?.message?.content || '';
    logAiMetrics(model, start, 0, false, completion.usage);
    const feedback = safeParseJSON(text);
    aiCache.set(cacheKey, feedback, 7200 * 1000); // 2 hours cache
    return feedback;
  } catch (error) {
    console.error('❌ generateCareerPlan Error:', error.message);
    throw error;
  }
};

/**
 * Refines/Re-creates the career roadmap and plan based on user requested modifications/feedback
 */
const refineCareerPlan = async (userName, historySummary, previousPlan, feedback) => {
  const start = Date.now();
  const model = COMPLEX_MODEL; // Higher reasoning quality required to modify plans structural details

  const prompt = `You are an elite career advisor. Modify the candidate's existing career roadmap/plans for ${userName} based on their request.
  
Candidate history summary:
${historySummary}

Previous Plan to modify:
- Study Roadmap: "${previousPlan.studyRoadmap}"
- Interview Roadmap: "${previousPlan.interviewRoadmap}"
- Weekly Learning Plan: "${previousPlan.weeklyLearningPlan}"
- Project Suggestions: ${JSON.stringify(previousPlan.projectIdeas || previousPlan.projectSuggestions)}
- Revision Suggestions: "${previousPlan.revisionSuggestions}"
- Personalized Advice: "${previousPlan.personalizedAdvice}"

User's Requested Modifications/Feedback:
"${feedback}"

Reconstruct the plan by incorporating the user's feedback. Ensure the returned output strictly matches the exact same JSON format.
Return ONLY a valid JSON object:
{
  "studyRoadmap": "Markdown-formatted updated study roadmap.",
  "interviewRoadmap": "Markdown-formatted updated interview roadmap.",
  "weeklyLearningPlan": "Markdown-formatted updated weekly calendar.",
  "projectSuggestions": ["project 1 details with stack", "project 2 details with stack"],
  "revisionSuggestions": "Updated topics to revise.",
  "personalizedAdvice": "Updated personal coaching guidance."
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'Respond only in raw JSON format.' },
        { role: 'user', content: prompt }
      ],
      model: model,
      temperature: 0.5,
      max_tokens: 3500,
    });

    const text = completion.choices[0]?.message?.content || '';
    logAiMetrics(model, start, 0, false, completion.usage);
    const feedbackData = safeParseJSON(text);
    return feedbackData;
  } catch (error) {
    console.error('❌ refineCareerPlan Error:', error.message);
    throw error;
  }
};

const generateCareerChatStream = async (userName, historySummary, plan, chatHistory) => {
  const recentHistory = (chatHistory || [])
    .filter(message => message.role === 'user' || message.role === 'assistant')
    .slice(-6);
  const optimizedHistory = [];
  let remainingHistoryChars = 6000;

  for (const message of recentHistory.reverse()) {
    if (remainingHistoryChars <= 0) break;
    const content = String(message.content || '');
    const maxLength = Math.min(1600, remainingHistoryChars);
    const boundedContent = content.length > maxLength ? content.slice(-maxLength) : content;
    optimizedHistory.unshift({ role: message.role, content: boundedContent });
    remainingHistoryChars -= boundedContent.length;
  }

  const roadmapContext = {
    studyRoadmap: String(plan.studyRoadmap || '').slice(0, 1000),
    interviewRoadmap: String(plan.interviewRoadmap || '').slice(0, 1000),
    weeklyLearningPlan: String(plan.weeklyLearningPlan || '').slice(0, 1000),
    projectSuggestions: (plan.projectSuggestions?.length ? plan.projectSuggestions : plan.projectIdeas || [])
      .slice(0, 3)
      .map(project => String(project).slice(0, 300)),
    revisionSuggestions: String(plan.revisionSuggestions || '').slice(0, 1000),
    personalizedAdvice: String(plan.personalizedAdvice || '').slice(0, 1000),
  };
  const systemPrompt = `You are a concise career mentor.
Candidate: ${userName}
Candidate history: ${String(historySummary || '').slice(0, 1500)}
Current roadmap:
${JSON.stringify(roadmapContext)}
Answer only career, study, interview, resume, and skill-development questions.
Use markdown and keep answers practical. Limit replies to 500 words.`;

  return await groq.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      ...optimizedHistory,
    ],
    model: COMPLEX_MODEL,
    temperature: 0.5,
    max_tokens: 1200,
    stream: true,
  });
};

module.exports = {
  generateQuestionsWithAnswers,
  evaluateAnswer,
  analyzeResume,
  generateResumeFollowUpStream,
  generateResumeFollowUp,
  generateFollowUpChatStream,
  generateFollowUpChat,
  generateCareerPlan,
  refineCareerPlan,
  generateCareerChatStream,
};
