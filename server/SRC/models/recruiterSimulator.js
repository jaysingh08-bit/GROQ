const mongoose = require("mongoose");

const recruiterSimulatorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    company: {
      type: String,
      enum: [
        "Google",
        "Amazon",
        "Microsoft",
        "TCS",
        "Infosys",
        "Startup",
      ],
      required: true,
    },

    interviewStyle: {
      type: String,
      default: "",
    },

    focusAreas: {
      type: [String],
      default: [],
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },

    evaluationCriteria: {
      type: [String],
      default: [],
    },

    questions: {
      type: [String],
      default: [],
    },

    feedback: {
      type: [String],
      default: [],
    },

    expectedStandard: {
      type: String,
      default: "",
    },

    performanceScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    meetsExpectedStandard: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "RecruiterSimulator",
  recruiterSimulatorSchema
);