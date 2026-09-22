const Session = require('../models/Session');
const Resume = require('../models/Resume');
const ActivityLog = require('../models/ActivityLog');
const { logActivity } = require('../utils/activityTracker');

/**
 * GET /api/dashboard
 * Compiles all data analytics for the logged-in user
 */
const getDashboardData = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Log dashboard visit activity
    await logActivity(userId, 'dashboard_visit', 'User viewed dashboard analytics');

    // 2. Fetch Sessions
    const sessions = await Session.find({ userId }).sort({ updatedAt: -1 });

    // 3. Compile session counters
    const totalInterviews = sessions.length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const pendingSessions = sessions.filter(s => s.status === 'pending').length;

    // 4. Calculate MCQ & Coding Accuracies
    let totalMcqQuestions = 0;
    let correctMcqQuestions = 0; // score >= 7.0
    let totalCodingQuestions = 0;
    let codingScoresSum = 0;

    sessions.forEach(session => {
      session.questions.forEach(q => {
        if (q.isAnswered) {
          if (q.type === 'MCQ') {
            totalMcqQuestions++;
            if (q.aiScore >= 7) {
              correctMcqQuestions++;
            }
          } else if (q.type === 'Coding' || q.type === 'Debugging') {
            totalCodingQuestions++;
            codingScoresSum += q.aiScore;
          }
        }
      });
    });

    const mcqAccuracy = totalMcqQuestions > 0 ? Math.round((correctMcqQuestions / totalMcqQuestions) * 100) : 0;
    const codingAccuracy = totalCodingQuestions > 0 ? Math.round(((codingScoresSum / totalCodingQuestions) / 10) * 100) : 0;

    // 5. Fetch Resume Scores
    const latestResume = await Resume.findOne({ userId }).sort({ createdAt: -1 });
    const resumeScore = latestResume ? latestResume.matchScore : 0;
    const atsScore = latestResume ? latestResume.atsScore : 0;

    // 6. Strongest & Weakest Topics
    // Group questions by focus areas/topics if possible, or group by jobRole/techStack
    const topicsMap = {};
    sessions.forEach(s => {
      const topic = s.jobRole;
      if (!topicsMap[topic]) {
        topicsMap[topic] = { scoreSum: 0, count: 0 };
      }
      topicsMap[topic].scoreSum += s.overallScore || 0;
      topicsMap[topic].count++;
    });

    const strongestTopics = [];
    const weakestTopics = [];

    Object.keys(topicsMap).forEach(topic => {
      const avg = topicsMap[topic].scoreSum / topicsMap[topic].count;
      if (avg >= 7) {
        strongestTopics.push(topic);
      } else {
        weakestTopics.push(topic);
      }
    });

    // Provide defaults if empty
    if (strongestTopics.length === 0 && sessions.length > 0) strongestTopics.push(sessions[0].jobRole);
    if (weakestTopics.length === 0 && sessions.length > 1) weakestTopics.push(sessions[sessions.length - 1].jobRole);

    // 7. Calculate Daily Activity logs for current week (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const logs = await ActivityLog.find({
      userId,
      createdAt: { $gte: sevenDaysAgo }
    });

    // Map logs to days of the week
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const activityMap = {};
    
    // Initialize last 7 days with 0
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayName = daysOfWeek[d.getDay()];
      activityMap[dayName] = 0;
    }

    logs.forEach(log => {
      const dayName = daysOfWeek[new Date(log.createdAt).getDay()];
      if (activityMap[dayName] !== undefined) {
        activityMap[dayName]++;
      }
    });

    const dailyActivity = Object.keys(activityMap).map(day => ({
      day,
      count: activityMap[day]
    }));

    // 8. Recent Sessions
    const recentSessions = sessions.slice(0, 5).map(s => ({
      _id: s._id,
      jobRole: s.jobRole,
      techStack: s.techStack,
      status: s.status,
      overallScore: s.overallScore,
      updatedAt: s.updatedAt,
      totalQuestions: s.totalQuestions
    }));

    // 9. Generate AI recommendations dynamically based on topic scores
    const recommendations = [];
    if (sessions.length === 0) {
      recommendations.push('Create your first technical mock interview session to evaluate your skills.');
    } else {
      if (mcqAccuracy < 60 && totalMcqQuestions > 0) {
        recommendations.push('Work on multiple-choice questions; focus on foundational concept revisions.');
      }
      if (codingAccuracy < 65 && totalCodingQuestions > 0) {
        recommendations.push('Practice debugging challenges and coding templates to strengthen syntax accuracy.');
      }
      if (latestResume) {
        if (atsScore < 70) {
          recommendations.push('Optimize your resume: fix missing keywords listed in your resume scan reports.');
        } else {
          recommendations.push('Resume looks solid! Keep practicing topic roadmaps in Career Assistant.');
        }
      } else {
        recommendations.push('Upload your PDF resume to check match scores against active job roles.');
      }
      weakestTopics.forEach(topic => {
        recommendations.push(`Revise technical questions in "${topic}" to improve your scoring index.`);
      });
    }

    res.status(200).json({
      success: true,
      stats: {
        totalInterviews,
        completedSessions,
        pendingSessions,
        mcqAccuracy,
        codingAccuracy,
        resumeScore,
        atsScore,
        strongestTopics,
        weakestTopics,
        dailyActivity,
        recentSessions,
        recommendations
      }
    });
  } catch (error) {
    console.error('❌ Dashboard Data Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to compile dashboard statistics.' });
  }
};

module.exports = { getDashboardData };
