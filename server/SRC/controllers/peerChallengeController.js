
const PeerChallenge = require("../models/peerChallenge");
const PeerRankingHistory = require("../models/peerRankingHistory");
const PeerChallengeStats = require("../models/peerChallengeStats");

const {
  generatePeerChallenge,
  evaluatePeerChallenge,
} = require("../services/peerChallengeService");

// Create an AI-generated peer challenge
const createChallenge = async (req, res) => {
  try {
    const allowedCategories = [
      "HR",
      "Technical",
      "Aptitude",
      "Domain-Specific",
    ];

    const allowedDifficulties = ["easy", "medium", "hard"];
    const allowedFrequencies = ["daily", "weekly"];

    const {
      category,
      difficulty = "medium",
      frequency = "daily",
    } = req.body;

    if (!category || !allowedCategories.includes(category)) {
      return res.status(400).json({
        message:
          "Invalid category. Choose HR, Technical, Aptitude, or Domain-Specific.",
      });
    }

    if (!allowedDifficulties.includes(difficulty)) {
      return res.status(400).json({
        message: "Invalid difficulty. Choose easy, medium, or hard.",
      });
    }

    if (!allowedFrequencies.includes(frequency)) {
      return res.status(400).json({
        message: "Invalid frequency. Choose daily or weekly.",
      });
    }

    const challenge = await generatePeerChallenge({
      category,
      difficulty,
    });

    if (
      !challenge ||
      typeof challenge.question !== "string" ||
      !challenge.question.trim() ||
      typeof challenge.correctAnswer !== "string" ||
      !challenge.correctAnswer.trim()
    ) {
      throw new Error("AI generated an invalid challenge.");
    }

    const peerChallenge = await PeerChallenge.create({
      title: challenge.title || "Interview Challenge",
      description: challenge.description || "",
      category,
      difficulty,
      frequency,
      challengeDate: new Date(),
      question: challenge.question.trim(),
      correctAnswer: challenge.correctAnswer.trim(),
      answer: "",
      score: 0,
      completedBy: [],
      isActive: true,
    });

    return res.status(201).json({
      message: "Peer challenge created successfully",
      challenge: peerChallenge,
    });
  } catch (error) {
    console.error("Create peer challenge error:", error.message);

    return res.status(500).json({
      message: "Failed to create peer challenge",
    });
  }
};

// Get all active challenges
const getChallenges = async (req, res) => {
  try {
    const challenges = await PeerChallenge.find({
      isActive: true,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Peer challenges retrieved successfully",
      challenges,
    });
  } catch (error) {
    console.error("Get peer challenges error:", error.message);

    return res.status(500).json({
      message: "Failed to retrieve peer challenges",
    });
  }
};

// Get one challenge
const getChallenge = async (req, res) => {
  try {
    const challenge = await PeerChallenge.findOne({
      _id: req.params.id,
      isActive: true,
    }).select("-correctAnswer");

    if (!challenge) {
      return res.status(404).json({
        message: "Active peer challenge not found",
      });
    }

    return res.status(200).json({
      message: "Peer challenge retrieved successfully",
      challenge,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid challenge ID",
      });
    }

    console.error("Get peer challenge error:", error.message);

    return res.status(500).json({
      message: "Failed to retrieve peer challenge",
    });
  }
};

// Evaluate a submitted answer and update user statistics
const evaluateChallengeAnswer = async (req, res) => {
  try {
    const { answer } = req.body;
    const userId = req.user.id;

    if (typeof answer !== "string" || !answer.trim()) {
      return res.status(400).json({
        message: "A non-empty answer is required",
      });
    }

    const challenge = await PeerChallenge.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!challenge) {
      return res.status(404).json({
        message: "Active peer challenge not found",
      });
    }

    const alreadyCompleted = challenge.completedBy.some(
      (item) => item.user.toString() === userId.toString()
    );

    if (alreadyCompleted) {
      return res.status(409).json({
        message: "You have already completed this challenge",
      });
    }

    const result = await evaluatePeerChallenge({
      question: challenge.question,
      correctAnswer: challenge.correctAnswer,
      userAnswer: answer.trim(),
    });

    const score = Number(result.score);

    if (
      !Number.isFinite(score) ||
      score < 0 ||
      score > 100 ||
      typeof result.feedback !== "string" ||
      !result.feedback.trim()
    ) {
      throw new Error("AI returned an invalid evaluation.");
    }

    // Store this user's result on the challenge.
    challenge.completedBy.push({
      user: userId,
      score,
      completedAt: new Date(),
    });

    // Do not overwrite the shared challenge's answer and score fields.
    await challenge.save();

    // Update this user's statistics.
    let stats = await PeerChallengeStats.findOne({
      user: userId,
    });

    if (!stats) {
      stats = new PeerChallengeStats({
        user: userId,
      });
    }

    stats.challengesCompleted += 1;
    stats.totalScore += score;
    stats.averageScore =
      stats.totalScore / stats.challengesCompleted;

    // Calculate daily streak using local calendar dates.
    const now = new Date();

    const startOfDay = (date) => {
      const resultDate = new Date(date);
      resultDate.setHours(0, 0, 0, 0);
      return resultDate;
    };

    if (stats.lastCompletedAt) {
      const lastDate = startOfDay(stats.lastCompletedAt);
      const today = startOfDay(now);

      const difference = Math.round(
        (today.getTime() - lastDate.getTime()) /
          (1000 * 60 * 60 * 24)
      );

      if (difference === 1) {
        stats.currentStreak += 1;
      } else if (difference > 1) {
        stats.currentStreak = 1;
      }
    } else {
      stats.currentStreak = 1;
    }

    stats.longestStreak = Math.max(
      stats.longestStreak,
      stats.currentStreak
    );

    stats.lastCompletedAt = now;

    await stats.save();

    return res.status(200).json({
      message: "Challenge evaluated successfully",
      score,
      feedback: result.feedback,
      stats: {
        challengesCompleted: stats.challengesCompleted,
        totalScore: stats.totalScore,
        averageScore:
          Math.round(stats.averageScore * 100) / 100,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid challenge ID",
      });
    }

    console.error(
      "Evaluate challenge answer error:",
      error.message
    );

    return res.status(500).json({
      message: "Failed to evaluate challenge answer",
    });
  }
};

// Get leaderboard
const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await PeerChallenge.aggregate([
      {
        $unwind: "$completedBy",
      },
      {
        $group: {
          _id: "$completedBy.user",
          totalScore: {
            $sum: "$completedBy.score",
          },
          challengesCompleted: {
            $sum: 1,
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $unwind: "$user",
      },
      {
        $project: {
          _id: 0,
          userId: "$user._id",
          name: "$user.name",
          totalScore: 1,
          challengesCompleted: 1,
          averageScore: {
            $round: [
              {
                $divide: [
                  "$totalScore",
                  "$challengesCompleted",
                ],
              },
              2,
            ],
          },
        },
      },
      {
        $sort: {
          totalScore: -1,
          averageScore: -1,
          name: 1,
        },
      },
      {
        $limit: 100,
      },
    ]);

    const rankedLeaderboard = leaderboard.map((user, index) => {
      let badge = "Beginner";
      let rank = "Bronze";

      if (user.totalScore >= 500) {
        badge = "Interview Master";
        rank = "Gold";
      } else if (user.totalScore >= 250) {
        badge = "Interview Pro";
        rank = "Silver";
      } else if (user.totalScore >= 100) {
        badge = "Rising Star";
        rank = "Silver";
      }

      return {
        rankPosition: index + 1,
        ...user,
        rank,
        badge,
      };
    });

    // This endpoint only reads the leaderboard.
    // Ranking history should be recorded by a separate snapshot operation.

    return res.status(200).json({
      message: "Leaderboard retrieved successfully",
      leaderboard: rankedLeaderboard,
    });
  } catch (error) {
    console.error("Get leaderboard error:", error.message);

    return res.status(500).json({
      message: "Failed to retrieve leaderboard",
    });
  }
};

// Get the current user's ranking history
const getRankingHistory = async (req, res) => {
  try {
    const history = await PeerRankingHistory.find({
      user: req.user.id,
    })
      .sort({ recordedAt: -1 })
      .limit(50);

    return res.status(200).json({
      message: "Ranking history retrieved successfully",
      history,
    });
  } catch (error) {
    console.error("Get ranking history error:", error.message);

    return res.status(500).json({
      message: "Failed to retrieve ranking history",
    });
  }
};

// Get the current user's challenge statistics
const getChallengeStats = async (req, res) => {
  try {
    const stats = await PeerChallengeStats.findOne({
      user: req.user.id,
    });

    if (!stats) {
      return res.status(200).json({
        message: "Challenge statistics retrieved successfully",
        stats: {
          challengesCompleted: 0,
          totalScore: 0,
          averageScore: 0,
          currentStreak: 0,
          longestStreak: 0,
          lastCompletedAt: null,
        },
      });
    }

    return res.status(200).json({
      message: "Challenge statistics retrieved successfully",
      stats: {
        challengesCompleted: stats.challengesCompleted,
        totalScore: stats.totalScore,
        averageScore:
          Math.round(stats.averageScore * 100) / 100,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        lastCompletedAt: stats.lastCompletedAt,
      },
    });
  } catch (error) {
    console.error("Get challenge stats error:", error.message);

    return res.status(500).json({
      message: "Failed to retrieve challenge statistics",
    });
  }
};

// Get daily challenges
const getDailyChallenges = async (req, res) => {
  try {
    const challenges = await PeerChallenge.find({
      isActive: true,
      frequency: "daily",
    })
      .select("-correctAnswer")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Daily challenges retrieved successfully",
      challenges,
    });
  } catch (error) {
    console.error("Get daily challenges error:", error.message);

    return res.status(500).json({
      message: "Failed to retrieve daily challenges",
    });
  }
};

// Get weekly challenges
const getWeeklyChallenges = async (req, res) => {
  try {
    const challenges = await PeerChallenge.find({
      isActive: true,
      frequency: "weekly",
    })
      .select("-correctAnswer")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Weekly challenges retrieved successfully",
      challenges,
    });
  } catch (error) {
    console.error("Get weekly challenges error:", error.message);

    return res.status(500).json({
      message: "Failed to retrieve weekly challenges",
    });
  }
};

// Save a snapshot of the current leaderboard rankings
const saveRankingSnapshot = async (req, res) => {
  try {
    const leaderboard = await PeerChallenge.aggregate([
      { $unwind: "$completedBy" },
      {
        $group: {
          _id: "$completedBy.user",
          totalScore: { $sum: "$completedBy.score" },
          challengesCompleted: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          userId: "$user._id",
          totalScore: 1,
          challengesCompleted: 1,
          averageScore: {
            $round: [
              { $divide: ["$totalScore", "$challengesCompleted"] },
              2,
            ],
          },
        },
      },
      { $sort: { totalScore: -1, averageScore: -1, userId: 1 } },
      { $limit: 100 },
    ]);

    const now = new Date();

    const snapshots = leaderboard.map((user, index) => {
      let rank = "Bronze";
      let badge = "Beginner";

      if (user.totalScore >= 500) {
        rank = "Gold";
        badge = "Interview Master";
      } else if (user.totalScore >= 250) {
        rank = "Silver";
        badge = "Interview Pro";
      } else if (user.totalScore >= 100) {
        rank = "Silver";
        badge = "Rising Star";
      }

      return {
        user: user.userId,
        rank: index + 1,
        totalScore: user.totalScore,
        challengesCompleted: user.challengesCompleted,
        averageScore: user.averageScore,
        badge,
        recordedAt: now,
      };
    });

    if (snapshots.length > 0) {
      await PeerRankingHistory.insertMany(snapshots);
    }

    return res.status(201).json({
      message: "Ranking snapshot saved successfully",
      usersRecorded: snapshots.length,
      recordedAt: now,
    });
  } catch (error) {
    console.error("Save ranking snapshot error:", error.message);

    return res.status(500).json({
      message: "Failed to save ranking snapshot",
    });
  }
};


module.exports = {
  createChallenge,
  getChallenges,
  getChallenge,
  evaluateChallengeAnswer,
  getDailyChallenges,
  getWeeklyChallenges,
  getLeaderboard,
  getRankingHistory,
  getChallengeStats,
  saveRankingSnapshot,
};