const express = require("express");

const {
  createAssessment,
  getAssessment,
  getAssessmentHistory,
  generateQuestions,
  evaluateAnswer,
} = require("../controllers/skillAssessmentController");

const { protect } = require("../middleware/auth");

const router = express.Router();

// Create a new skill assessment
router.post("/", protect, createAssessment);

// Get latest skill assessment
router.get("/", protect, getAssessment);

// Get assessment history
router.get("/history", protect, getAssessmentHistory);
router.post("/generate", protect, generateQuestions);
router.post("/evaluate", protect, evaluateAnswer);

module.exports = router;