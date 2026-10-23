const express = require("express");

const {
  generateReadiness,
  getReadiness,
  getReadinessHistory,
} = require("../controllers/placementReadinessController");

const { protect } = require("../middleware/auth");

const router = express.Router();

// Generate placement readiness report
router.post("/generate", protect, generateReadiness);

// Get latest readiness report
router.get("/", protect, getReadiness);

// Get readiness history
router.get("/history", protect, getReadinessHistory);

module.exports = router;