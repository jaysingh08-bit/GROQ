const RecruiterSimulator = require("../models/recruiterSimulator");

const {
  generateRecruiterSimulation,
  evaluateRecruiterAnswers,
} = require("../services/recruiterSimulatorService");

const createSimulation = async (req, res) => {
  try {
    const userId = req.user.id;

    const allowedCompanies = [
      "Google",
      "Amazon",
      "Microsoft",
      "TCS",
      "Infosys",
      "Startup",
    ];

    const { company, candidateProfile = "" } = req.body;

    if (!company) {
      return res.status(400).json({
        message: "Company is required",
      });
    }

    if (!allowedCompanies.includes(company)) {
      return res.status(400).json({
        message:
          "Invalid company. Choose Google, Amazon, Microsoft, TCS, Infosys, or Startup.",
      });
    }

    const simulation = await generateRecruiterSimulation({
      company,
      candidateProfile,
    });

    const recruiterSimulation = await RecruiterSimulator.create({
      user: userId,
      company,

      interviewStyle:
        simulation.interviewStyle || "",

      focusAreas:
        simulation.focusAreas || [],

      difficulty:
        simulation.difficulty || "medium",

      evaluationCriteria:
        simulation.evaluationCriteria || [],

      questions:
        simulation.questions || [],

      expectedStandard:
        simulation.expectedStandard || "",

      feedback: [],
      performanceScore: 0,
      meetsExpectedStandard: false,
    });

    return res.status(201).json({
      message: "Recruiter simulation created successfully",
      simulation: recruiterSimulation,
    });
  } catch (error) {
    console.error("Create recruiter simulation error:", error);

    return res.status(500).json({
      message: "Failed to create recruiter simulation",
      error: error.message,
    });
  }
};

const getSimulations = async (req, res) => {
  try {
    const simulations = await RecruiterSimulator.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Recruiter simulations retrieved successfully",
      simulations,
    });
  } catch (error) {
    console.error("Get recruiter simulations error:", error);

    return res.status(500).json({
      message: "Failed to retrieve recruiter simulations",
      error: error.message,
    });
  }
};

const getSimulation = async (req, res) => {
  try {
    const simulation = await RecruiterSimulator.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!simulation) {
      return res.status(404).json({
        message: "Recruiter simulation not found",
      });
    }

    return res.status(200).json({
      message: "Recruiter simulation retrieved successfully",
      simulation,
    });
  } catch (error) {
    console.error("Get recruiter simulation error:", error);

    return res.status(500).json({
      message: "Failed to retrieve recruiter simulation",
      error: error.message,
    });
  }
};
const evaluateSimulation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { answers } = req.body;

    if (!Array.isArray(answers)) {
      return res.status(400).json({
        message: "Answers must be an array of strings.",
      });
    }

    const simulation = await RecruiterSimulator.findOne({
      _id: req.params.id,
      user: userId,
    });

    if (!simulation) {
      return res.status(404).json({
        message: "Recruiter simulation not found.",
      });
    }

    const result = await evaluateRecruiterAnswers({
      company: simulation.company,
      questions: simulation.questions,
      answers,
      evaluationCriteria: simulation.evaluationCriteria,
      expectedStandard: simulation.expectedStandard,
    });

    simulation.feedback = result.feedback;
    simulation.performanceScore = result.performanceScore;
    simulation.meetsExpectedStandard =
      result.meetsExpectedStandard;

    await simulation.save();

    return res.status(200).json({
      message: "Recruiter simulation evaluated successfully.",
      simulation,
    });
  } catch (error) {
    console.error("Evaluate recruiter simulation error:", error.message);

    return res.status(500).json({
      message: "Failed to evaluate recruiter simulation.",
    });
  }
};

module.exports = {
  createSimulation,
  getSimulations,
  getSimulation,
  evaluateSimulation,
};
