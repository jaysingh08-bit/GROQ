const mongoose = require("mongoose");

const peerRankingHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    rank: {
      type: Number,
      required: true,
    },

    totalScore: {
      type: Number,
      min: 0,
      default: 0,
    },

    challengesCompleted: {
      type: Number,
      min: 0,
      default: 0,
    },

    averageScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    badge: {
      type: String,
      default: "Beginner",
    },

    recordedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "PeerRankingHistory",
  peerRankingHistorySchema
);