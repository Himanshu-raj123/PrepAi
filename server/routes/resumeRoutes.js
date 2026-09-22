const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { upload, uploadResume, getLatestResume, getAllResumes, getResumeById, chatResume, deleteResume, renameResume } = require('../controllers/resumeController');

const router = express.Router();

router.post('/upload', protect, upload.single('resume'), uploadResume);
router.get('/latest', protect, getLatestResume);
router.get('/', protect, getAllResumes);
router.get('/:id', protect, getResumeById);
router.delete('/:id', protect, deleteResume);
router.put('/:id/rename', protect, renameResume);
router.post('/chat', protect, chatResume);

module.exports = router;
