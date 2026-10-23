const express = require("express");

const {
  createChallenge,
  getChallenges,
  getChallenge,
  evaluateChallengeAnswer,
  getLeaderboard,
  getRankingHistory,
  getChallengeStats,
  getDailyChallenges,
  getWeeklyChallenges,
  saveRankingSnapshot,
} = require("../controllers/peerChallengeController");

const { protect , authorize} = require("../middleware/auth");

const router = express.Router();
router.get("/stats", protect, getChallengeStats);

router.post("/create", protect,authorize("admin"), createChallenge);
router.get(
  "/daily",
  protect,
  getDailyChallenges
);

router.get(
  "/weekly",
  protect,
  getWeeklyChallenges
);

router.get("/", protect, getChallenges);

router.get(
  "/leaderboard",
  protect,
  getLeaderboard
);

router.get(
  "/ranking-history",
  protect,
  getRankingHistory
);
router.post("/ranking-history/snapshot", protect, saveRankingSnapshot);

router.get("/:id", protect, getChallenge);

router.post(
  "/:id/evaluate",
  protect,
  evaluateChallengeAnswer
);


module.exports = router;