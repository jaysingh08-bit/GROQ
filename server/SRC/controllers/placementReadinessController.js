const PlacementReadiness = require("../models/placementReadiness");
const Resume = require("../models/resume");
const SkillAssessment = require("../models/skillAssessment");
const Interview = require("../models/interview");

const {
  generatePlacementRecommendations,
} = require("../services/placementReadinessService");

const generateReadiness = async (req, res) => {
  try {
    const userId = req.user.id;

    const allowedCandidateTypes = [
      "Fresher",
      "Internship Seeker",
      "Experienced",
    ];

    const candidateType = req.body.candidateType || "Fresher";

    if (!allowedCandidateTypes.includes(candidateType)) {
      return res.status(400).json({
        message:
          "Invalid candidate type. Use Fresher, Internship Seeker, or Experienced.",
      });
    }

    // Get latest resume
    const resume = await Resume.findOne({
      user: userId,
    }).sort({ createdAt: -1 });

    // Calculate resume score
    let resumeScore = 0;

    if (resume) {
      const skillsCount = resume.analysis?.skills?.length || 0;
      const projectsCount = resume.analysis?.projects?.length || 0;
      const educationCount = resume.analysis?.education?.length || 0;
      const experienceCount = resume.analysis?.experience?.length || 0;
      const certificationsCount =
        resume.analysis?.certifications?.length || 0;

      resumeScore = Math.min(
        100,
        skillsCount * 5 +
          projectsCount * 10 +
          educationCount * 10 +
          experienceCount * 10 +
          certificationsCount * 5
      );
    }

    // Get latest completed interview
    const interview = await Interview.findOne({
      user: userId,
      status: "completed",
    }).sort({ createdAt: -1 });

    // Calculate interview score
    let interviewScore = 0;

    if (interview && interview.questions.length > 0) {
      const answeredQuestions = interview.questions.filter(
        (question) =>
          !question.skipped &&
          question.answer &&
          question.answer.trim() !== ""
      );

      if (answeredQuestions.length > 0) {
        const totalInterviewScore = answeredQuestions.reduce(
          (sum, question) => sum + (question.score || 0),
          0
        );

        interviewScore = Math.round(
         ( totalInterviewScore / answeredQuestions.length )* 10
        );
      }
    }

    // Get latest skill assessment
    const skillAssessment = await SkillAssessment.findOne({
      user: userId,
    }).sort({ createdAt: -1 });

    let skillAssessmentScore = 0;

    if (skillAssessment) {
      skillAssessmentScore = skillAssessment.totalScore || 0;
    }

    // Calculate overall readiness score
    const readinessScore = Math.round(
      (resumeScore + interviewScore + skillAssessmentScore) / 3
    );

    // Classification
  const highPotentialThreshold = Number(
  process.env.READINESS_HIGH_POTENTIAL_THRESHOLD || 80
);

const placementReadyThreshold = Number(
  process.env.READINESS_PLACEMENT_READY_THRESHOLD || 60
);

let classification = "Needs Improvement";

if (readinessScore >= highPotentialThreshold) {
  classification = "High Potential Candidate";
} else if (readinessScore >= placementReadyThreshold) {
  classification = "Placement Ready";
}

    // Generate AI recommendations
    const recommendations =
      await generatePlacementRecommendations({
        resume,
        interviewScore,
        skillAssessment,
        candidateType,
      });

    // Save readiness report
    const readiness = await PlacementReadiness.create({
      user: userId,

      readinessScore,
      classification,

      resumeScore,
      interviewScore,
      skillAssessmentScore,

      weakTechnicalAreas:
        recommendations.weakTechnicalAreas || [],

      communicationGaps:
        recommendations.communicationGaps || [],

      missingIndustrySkills:
        recommendations.missingIndustrySkills || [],

      personalizedRoadmap:
        recommendations.personalizedRoadmap || [],

      technologyRecommendations:
        recommendations.technologyRecommendations || [],

      projectRecommendations:
        recommendations.projectRecommendations || [],

      certificationRecommendations:
        recommendations.certificationRecommendations || [],

      interviewTopicRecommendations:
        recommendations.interviewTopicRecommendations || [],

      candidateType,
    });

    return res.status(201).json({
      message: "Placement readiness generated successfully",
      readiness,
    });
  } catch (error) {
    console.error("Generate readiness error:", error);

    return res.status(500).json({
      message: "Failed to generate placement readiness",

    });
  }
};

const getReadiness = async (req, res) => {
  try {
    const readiness = await PlacementReadiness.findOne({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    if (!readiness) {
      return res.status(404).json({
        message: "No placement readiness report found",
      });
    }

    return res.status(200).json({
      message: "Placement readiness retrieved successfully",
      readiness,
    });
  } catch (error) {
    console.error("Get readiness error:", error);

    return res.status(500).json({
      message: "Failed to retrieve placement readiness",

    });
  }
};

const getReadinessHistory = async (req, res) => {
  try {
    const history = await PlacementReadiness.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Placement readiness history retrieved successfully",
      history,
    });
  } catch (error) {
    console.error("Get readiness history error:", error);

    return res.status(500).json({
      message: "Failed to retrieve readiness history",

    });
  }
};

module.exports = {
  generateReadiness,
  getReadiness,
  getReadinessHistory,
};
