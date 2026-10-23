const mongoose = require("mongoose");

const peerChallengeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      default: "",
    },

    category: {
      type: String,
      enum: [
        "HR",
        "Technical",
        "Aptitude",
        "Domain-Specific",
      ],
      required: true,
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
frequency: {
  type: String,
  enum: ["daily", "weekly"],
  default: "daily",
},

challengeDate: {
  type: Date,
  default: Date.now,
},
    question: {
      type: String,
      required: true,
    },

    answer: {
      type: String,
      default: "",
    },

    correctAnswer: {
      type: String,
      default: "",
    },

    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    completedBy: {
      type: [
        {
          user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
          },

          score: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
          },

          completedAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "PeerChallenge",
  peerChallengeSchema
);