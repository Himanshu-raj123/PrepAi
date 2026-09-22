const ActivityLog = require('../models/ActivityLog');

/**
 * Utility function to log user activity logs
 * @param {string} userId - ID of the user triggering the event
 * @param {string} event - The activity category
 * @param {string} details - Additional text info
 */
const logActivity = async (userId, event, details = '') => {
  try {
    if (!userId) return;
    await ActivityLog.create({
      userId,
      event,
      details,
    });
    console.log(`📝 Activity logged: ${event} for user ${userId}`);
  } catch (error) {
    console.error('❌ Failed to log activity:', error.message);
  }
};

module.exports = { logActivity };
