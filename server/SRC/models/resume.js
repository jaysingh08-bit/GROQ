const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    fileName: {
      type: String,
      required: true,
    },

    resumeText: {
      type: String,
      default: "",
    },

    analysis: {
      skills: {
        type: [String],
        default: [],
      },

      education: {
        type: [
          {
            institution: { type: String, default: "" },
            degree: { type: String, default: "" },
            duration: { type: String, default: "" },
          },
        ],
        default: [],
      },

      experience: {
        type: [
          {
            company: { type: String, default: "" },
            role: { type: String, default: "" },
            duration: { type: String, default: "" },
            description: { type: String, default: "" },
          },
        ],
        default: [],
      },

      projects: {
        type: [
          {
            name: { type: String, default: "" },
            techStack: {
              type: [String],
              default: [],
            },
            liveLink: { type: String, default: "" },
            description: { type: String, default: "" },
          },
        ],
        default: [],
      },

      certifications: {
        type: [String],
        default: [],
      },

      strengths: {
        type: [String],
        default: [],
      },

      missingSkills: {
        type: [String],
        default: [],
      },

      summary: {
        type: String,
        default: "",
      },
    },

    analyzedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Resume", resumeSchema);