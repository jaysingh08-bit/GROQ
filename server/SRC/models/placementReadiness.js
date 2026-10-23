const mongoose = require("mongoose");

const placementReadinessSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    readinessScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    classification: {
      type: String,
      enum: [
        "Placement Ready",
        "Needs Improvement",
        "High Potential Candidate",
      ],
      default: "Needs Improvement",
    },

    resumeScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    interviewScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    skillAssessmentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    weakTechnicalAreas: {
      type: [String],
      default: [],
    },

    communicationGaps: {
      type: [String],
      default: [],
    },

    missingIndustrySkills: {
      type: [String],
      default: [],
    },

    personalizedRoadmap: {
      type: [String],
      default: [],
    },

    technologyRecommendations: {
      type: [String],
      default: [],
    },

    projectRecommendations: {
      type: [String],
      default: [],
    },

    certificationRecommendations: {
      type: [String],
      default: [],
    },

    interviewTopicRecommendations: {
      type: [String],
      default: [],
    },

    candidateType: {
      type: String,
      enum: [
        "Fresher",
        "Internship Seeker",
        "Experienced",
      ],
      default: "Fresher",
    },

    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "PlacementReadiness",
  placementReadinessSchema
);