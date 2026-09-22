const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { getCareerPlan, refineCareerPlan } = require('../controllers/careerController');

const router = express.Router();

router.get('/', protect, getCareerPlan);
router.post('/refine', protect, refineCareerPlan);

module.exports = router;
