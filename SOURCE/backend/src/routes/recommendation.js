const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendationController');
const { protect } = require('../middlewares/auth');

// Public routes (some might need optional auth handling inside controller)
router.post('/track', recommendationController.trackEvent);
router.get('/trending', recommendationController.getTrending);

// Protected routes (or can be public with optional user ID)
// Using :userId param but also checking auth token in controller if needed
router.get('/:userId', recommendationController.getRecommendations);

module.exports = router;
