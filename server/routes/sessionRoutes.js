const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/sessionController');

const router = express.Router();

router.route('/')
  .get(protect, getAllSessions)
  .post(protect, createSession);

router.route('/:id')
  .get(protect, getSessionById)
  .delete(protect, deleteSession);

router.put('/:id/rename', protect, renameSession);
router.post('/:id/duplicate', protect, duplicateSession);
router.put('/:id/retry', protect, retrySession);

router.patch('/:id/questions/:qIndex/pin', protect, togglePin);
router.post('/:id/questions/:qIndex/chat', protect, handleQuestionChat);
router.put('/:id/questions/:qIndex/submit', protect, submitAnswer);
router.put('/:id/questions/:qIndex/answer', protect, submitAnswer);

module.exports = router;
