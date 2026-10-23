const express = require("express");

const router = express.Router();

const {
  startInterview,
  generateFirstQuestion,
  submitAnswer,
  skipQuestion,
  getInterview,
  completeInterview,
  getInterviews,
} = require("../controllers/interviewController");

const { protect } = require("../middleware/auth");

// ==========================================
// Start interview
// ==========================================

router.post(
  "/start",
  protect,
  startInterview
);

// ==========================================
// Get all previous interviews
// IMPORTANT: This must come BEFORE /:id
// ==========================================

router.get(
  "/",
  protect,
  getInterviews
);

// ==========================================
// Generate question
// ==========================================

router.post(
  "/:id/question",
  protect,
  generateFirstQuestion
);

// ==========================================
// Submit answer
// ==========================================

router.post(
  "/:id/answer",
  protect,
  submitAnswer
);

// ==========================================
// Skip question
// ==========================================

router.post(
  "/:id/skip",
  protect,
  skipQuestion
);

// ==========================================
// Complete interview
// ==========================================

router.post(
  "/:id/complete",
  protect,
  completeInterview
);

// ==========================================
// Get single interview
// ==========================================

router.get(
  "/:id",
  protect,
  getInterview
);

module.exports = router;