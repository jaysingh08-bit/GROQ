const SkillAssessment = require("../models/skillAssessment");
const {
  generateSkillQuestions,
  evaluateSkillAnswer,
} = require("../services/skillAssessmentService");

// Create skill assessment
exports.createAssessment = async (req, res) => {
  try {
    const { category, skills, totalScore } = req.body;

    if (!category || !skills || skills.length === 0) {
      return res.status(400).json({
        message: "Category and skills are required",
      });
    }

    const assessment = await SkillAssessment.create({
      user: req.user.id,
      category,
      skills,
      totalScore: totalScore || 0,
      completedAt: new Date(),
    });

    return res.status(201).json({
      message: "Skill assessment created successfully",
      assessment,
    });
  } catch (error) {
    console.error("Create assessment error:", error);

    return res.status(500).json({
      message: "Failed to create skill assessment",
      error: error.message,
    });
  }
};

// Get latest skill assessment
exports.getAssessment = async (req, res) => {
  try {
    const assessment = await SkillAssessment.findOne({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    if (!assessment) {
      return res.status(404).json({
        message: "No skill assessment found",
      });
    }

    return res.status(200).json({
      message: "Skill assessment retrieved successfully",
      assessment,
    });
  } catch (error) {
    console.error("Get assessment error:", error);

    return res.status(500).json({
      message: "Failed to retrieve skill assessment",
      error: error.message,
    });
  }
};

// Get assessment history
exports.getAssessmentHistory = async (req, res) => {
  try {
    const assessments = await SkillAssessment.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Skill assessment history retrieved successfully",
      assessments,
    });
  } catch (error) {
    console.error("Get assessment history error:", error);

    return res.status(500).json({
      message: "Failed to retrieve assessment history",
      error: error.message,
    });
  }
};
// Generate AI skill assessment questions
exports.generateQuestions = async (req, res) => {
  try {
    const { category, skills } = req.body;

    if (!category || !skills || skills.length === 0) {
      return res.status(400).json({
        message: "Category and skills are required",
      });
    }

    const result = await generateSkillQuestions(
      category,
      skills
    );

    return res.status(200).json({
      message: "AI skill assessment questions generated successfully",
      category,
      questions: result.questions,
    });
  } catch (error) {
    console.error("Generate questions error:", error);

    return res.status(500).json({
      message: "Failed to generate skill assessment questions",
      error: error.message,
    });
  }
};
// Evaluate a skill assessment answer
exports.evaluateAnswer = async (req, res) => {
  try {
    const {
      assessmentId,
      skill,
      question,
      answer,
    } = req.body;

    if (!assessmentId || !skill || !question || !answer) {
      return res.status(400).json({
        message:
          "Assessment ID, skill, question, and answer are required",
      });
    }

    // Find assessment
    const assessment = await SkillAssessment.findOne({
      _id: assessmentId,
      user: req.user.id,
    });

    if (!assessment) {
      return res.status(404).json({
        message: "Skill assessment not found",
      });
    }

    // Ask AI to evaluate answer
    const result = await evaluateSkillAnswer(
      skill,
      question,
      answer
    );

    // Save evaluation
    assessment.answers.push({
      skill,
      question,
      answer,
      score: result.score,
      level: result.level,
      feedback: result.feedback,
      strengths: result.strengths,
      improvements: result.improvements,
    });

    // Calculate overall score
    const totalAnswers = assessment.answers.length;

    const totalScore = assessment.answers.reduce(
      (sum, item) => sum + item.score,
      0
    );

    assessment.totalScore = Math.round(
      totalScore / totalAnswers
    );

    // Update skill summary
    const existingSkill = assessment.skills.find(
      (item) => item.skill === skill
    );

    if (existingSkill) {
      existingSkill.score = result.score;
      existingSkill.level = result.level;
    } else {
      assessment.skills.push({
        skill,
        score: result.score,
        level: result.level,
      });
    }

    await assessment.save();

    return res.status(200).json({
      message: "Answer evaluated and saved successfully",

      evaluation: result,

      assessment: {
        id: assessment._id,
        totalScore: assessment.totalScore,
        skills: assessment.skills,
        answersCount: assessment.answers.length,
      },
    });
  } catch (error) {
    console.error("Evaluate and save answer error:", error);

    return res.status(500).json({
      message: "Failed to evaluate and save answer",
      error: error.message,
    });
  }
};