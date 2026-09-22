const multer = require('multer');
const { PDFParse } = require('pdf-parse');
const Resume = require('../models/Resume');
const { analyzeResume, generateResumeFollowUp } = require('../services/aiService');
const { logActivity } = require('../utils/activityTracker');

// Configure multer memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are supported!'), false);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

/**
 * POST /api/resume/upload
 * Extracts text, analyzes with Job Description, and generates scores
 */
const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a PDF resume file.' });
    }

    const { jobDescription } = req.body;
    console.log(`📑 Parsing uploaded PDF resume: ${req.file.originalname}`);

    // Parse PDF buffer using new PDFParse
    const parser = new PDFParse({ data: req.file.buffer });
    const pdfData = await parser.getText();
    const extractedText = pdfData.text;

    if (!extractedText.trim()) {
      return res.status(400).json({ success: false, message: 'Could not extract text from PDF. Ensure it is not an scanned image.' });
    }

    console.log(`🤖 Analyzing resume with AI...`);
    const analysis = await analyzeResume(extractedText, jobDescription || '');

    // Save/Update in DB
    const resume = await Resume.create({
      userId: req.user._id,
      filename: req.file.originalname,
      extractedText,
      jobDescription: jobDescription || '',
      atsScore: analysis.atsScore || 0,
      matchScore: analysis.matchScore || 0,
      missingKeywords: analysis.missingKeywords || [],
      missingSkills: analysis.missingSkills || [],
      projectSuggestions: analysis.projectSuggestions || [],
      certificationSuggestions: analysis.certificationSuggestions || [],
      summary: analysis.summary || '',
      interviewReadiness: analysis.interviewReadiness || '',
      chatHistory: [
        {
          role: 'system',
          content: 'You are now an AI advisor locked onto the candidate\'s resume context. Be clear and helpful.'
        }
      ]
    });

    // Log Activity
    await logActivity(req.user._id, 'resume_upload', `Uploaded resume: ${req.file.originalname} (ATS: ${resume.atsScore}%)`);

    res.status(200).json({ success: true, resume });
  } catch (error) {
    console.error('❌ Resume Upload/Parse Error:', error.message);
    res.status(500).json({ success: false, message: error.message || 'Failed to process resume PDF.' });
  }
};

/**
 * GET /api/resume/latest
 * Retrieves the latest uploaded resume analysis
 */
const getLatestResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    if (!resume) {
      return res.status(200).json({ success: true, resume: null });
    }
    res.status(200).json({ success: true, resume });
  } catch (error) {
    console.error('❌ Get Latest Resume Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch resume analysis.' });
  }
};

/**
 * GET /api/resume
 * Retrieves all uploaded resumes for the user
 */
const getAllResumes = async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, resumes });
  } catch (error) {
    console.error('❌ Get All Resumes Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch resumes.' });
  }
};

/**
 * GET /api/resume/:id
 * Retrieves a specific resume analysis
 */
const getResumeById = async (req, res) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user._id });
    if (!resume) {
      return res.status(404).json({ success: false, message: 'Resume analysis not found.' });
    }
    res.status(200).json({ success: true, resume });
  } catch (error) {
    console.error('❌ Get Resume By ID Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch resume.' });
  }
};

/**
 * POST /api/resume/chat
 * Conversations locked onto resume text
 */
const chatResume = async (req, res) => {
  try {
    const { message, resumeId } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    let resume;
    if (resumeId) {
      resume = await Resume.findOne({ _id: resumeId, userId: req.user._id });
    } else {
      resume = await Resume.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    }

    if (!resume) {
      return res.status(404).json({ success: false, message: 'No resume found. Upload a resume first.' });
    }

    // Append user message
    resume.chatHistory.push({ role: 'user', content: message });

    await logActivity(req.user._id, 'ai_request', 'AI chat prompt on resume');

    // Set headers for Server-Sent Events streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const { generateResumeFollowUpStream } = require('../services/aiService');
    const stream = await generateResumeFollowUpStream(
      resume.extractedText,
      resume.chatHistory.map(msg => ({ role: msg.role, content: msg.content }))
    );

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
    console.log(`[AI Streaming Log] Resume Chat | TTFT: ${firstTokenTime}ms | Total Duration: ${duration}ms`);

    // Append AI response and save
    resume.chatHistory.push({ role: 'assistant', content: fullResponse });
    await resume.save();

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('❌ Streaming chatResume Error:', error.message);
    if (res.headersSent) {
      res.write('data: [ERROR]\n\n');
      res.end();
    } else {
      res.status(500).json({ success: false, message: 'Failed to generate chat response.' });
    }
  }
};

/**
 * DELETE /api/resume/:id
 * Deletes a resume scan and its chats
 */
const deleteResume = async (req, res) => {
  try {
    console.log(`🗑️ Delete Resume Request received for ID: ${req.params.id} by user: ${req.user._id}`);
    const resume = await Resume.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!resume) {
      console.log('⚠️ Resume review to delete not found in database.');
      return res.status(404).json({ success: false, message: 'Resume analysis not found.' });
    }
    console.log('✅ Resume review deleted successfully from DB.');
    res.status(200).json({ success: true, message: 'Resume review deleted successfully.' });
  } catch (error) {
    console.error('❌ Delete Resume Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to delete resume.' });
  }
};

/**
 * PUT /api/resume/:id/rename
 * Renames a resume filename
 */
const renameResume = async (req, res) => {
  try {
    const { filename } = req.body;
    console.log(`✏️ Rename Resume Request received for ID: ${req.params.id} to new name: ${filename}`);
    if (!filename || !filename.trim()) {
      return res.status(400).json({ success: false, message: 'Filename is required.' });
    }
    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { filename: filename.trim() },
      { new: true }
    );
    if (!resume) {
      return res.status(404).json({ success: false, message: 'Resume analysis not found.' });
    }
    res.status(200).json({ success: true, resume });
  } catch (error) {
    console.error('❌ Rename Resume Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to rename resume.' });
  }
};

module.exports = {
  upload,
  uploadResume,
  getLatestResume,
  getAllResumes,
  getResumeById,
  chatResume,
  deleteResume,
  renameResume
};
