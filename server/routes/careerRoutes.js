const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { getCareerPlan, refineCareerPlan, chatCareer } = require('../controllers/careerController');

const router = express.Router();

router.get('/', protect, getCareerPlan);
router.post('/refine', protect, refineCareerPlan);
router.post('/chat', protect, chatCareer);

module.exports = router;
