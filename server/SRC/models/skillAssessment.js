const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema(
  {
    skill: {
      type: String,
      required: true,
    },

    question: {
      type: String,
      required: true,
    },

    answer: {
      type: String,
      required: true,
    },

    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    level: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },

    feedback: {
      type: String,
      default: "",
    },

    strengths: {
      type: [String],
      default: [],
    },

    improvements: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

const skillAssessmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    category: {
      type: String,
      enum: [
        "Technical",
        "Aptitude",
        "HR",
        "Domain-Specific",
      ],
      required: true,
    },

    skills: [
      {
        skill: {
          type: String,
          required: true,
        },

        score: {
          type: Number,
          min: 0,
          max: 100,
          default: 0,
        },

        level: {
          type: String,
          enum: ["Beginner", "Intermediate", "Advanced"],
          default: "Beginner",
        },
      },
    ],

    answers: {
      type: [answerSchema],
      default: [],
    },

    totalScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    assessmentType: {
      type: String,
      default: "AI Skill Assessment",
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "SkillAssessment",
  skillAssessmentSchema
);