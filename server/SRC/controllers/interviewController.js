const Interview = require("../models/interview");

const {
  generateQuestion,
  generateFollowUpQuestion,
  evaluateAnswer,
} = require("../services/groqService");


// ======================================================
// NORMALIZE ANSWER
// Used for repeated-answer detection
// ======================================================

const normalizeAnswer = (answer) => {
  return answer
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
};


// ======================================================
// BUILD INTERVIEW CONTEXT
// IMPORTANT:
// Only completed, non-skipped questions are included.
// ======================================================

const buildInterviewContext = (interview) => {
  return interview.questions
    .filter(
      (question) =>
        question.answer &&
        question.answer.trim() !== "" &&
        !question.skipped
    )
    .map((question) => ({
      question: question.question,

      answer: question.answer,

      score: question.score,

      feedback: question.feedback,

      difficulty: question.difficulty,

      topic: question.topic,
    }));
};


// ======================================================
// GET PREVIOUS QUESTIONS
// Used to prevent duplicate questions
// ======================================================

const getPreviousQuestions = (interview) => {
  return interview.questions.map(
    (question) =>
      question.question
  );
};


// ======================================================
// START NEW INTERVIEW
// ======================================================

const startInterview = async (
  req,
  res
) => {
  try {
    const interview =
      await Interview.create({
        user: req.user.id,

        title:
          "AI Mock Interview",

        difficulty:
          "easy",

        status:
          "in_progress",

        questions: [],

        currentQuestionIndex: 0,

        totalScore: 0,

        questionsAsked: 0,

        questionsSkipped: 0,
      });

    return res.status(201).json({
      message:
        "Interview started successfully",

      interview,
    });
  } catch (error) {
    console.error(
      "Start interview error:",
      error
    );

    return res.status(500).json({
      message:
        "Server error",
    });
  }
};


// ======================================================
// GENERATE QUESTION
// ======================================================

const generateFirstQuestion = async (
  req,
  res
) => {
  try {
    const interview =
      await Interview.findOne({
        _id: req.params.id,

        user: req.user.id,
      });

    if (!interview) {
      return res.status(404).json({
        message:
          "Interview not found",
      });
    }

    if (
      interview.status ===
      "completed"
    ) {
      return res.status(400).json({
        message:
          "Interview is already completed",
      });
    }


    // ==================================================
    // Check current question
    // ==================================================

    const currentQuestion =
  interview.questions[
    interview.currentQuestionIndex
  ];

// Recover if the index is beyond the end of the array.
if (!currentQuestion) {
  interview.currentQuestionIndex =
    interview.questions.length;

  await interview.save();
}

    if (
      currentQuestion &&
      !currentQuestion.answer &&
      !currentQuestion.skipped
    ) {
      return res.status(200).json({
        message:
          "Current question already exists",

        question:
          currentQuestion.question,

        difficulty:
          currentQuestion.difficulty,

        interviewId:
          interview._id,

        currentQuestionIndex:
          interview.currentQuestionIndex,
      });
    }


    // ==================================================
    // Build AI context
    // ==================================================

    const interviewContext =
      buildInterviewContext(
        interview
      );

    const previousQuestions =
      getPreviousQuestions(
        interview
      );

    console.log(
      "Interview context:",
      JSON.stringify(
        interviewContext,
        null,
        2
      )
    );

    console.log(
      "Previous questions:",
      previousQuestions
    );


    // ==================================================
    // Generate unique question
    // ==================================================

    let question = null;

    for (
      let attempt = 1;
      attempt <= 3;
      attempt++
    ) {
      const generatedQuestion =
        await generateQuestion(
          interview.difficulty,

          "general technical interview",

          previousQuestions,

          interviewContext
        );

      const normalizedGeneratedQuestion =
        generatedQuestion
          .trim()
          .toLowerCase();

      const duplicate =
        interview.questions.some(
          (existingQuestion) =>
            existingQuestion.question
              .trim()
              .toLowerCase() ===
            normalizedGeneratedQuestion
        );

      if (!duplicate) {
        question =
          generatedQuestion;

        break;
      }

      console.log(
        `Duplicate question detected. Retrying... Attempt ${attempt}`
      );
    }


    if (!question) {
      return res.status(500).json({
        message:
          "Failed to generate a unique question",
      });
    }


    // ==================================================
    // Save question
    // ==================================================

    interview.questions.push({
      question,

      difficulty:
        interview.difficulty,

      topic:
        "general",
    });

    interview.questionsAsked +=
      1;

    await interview.save();


    // ==================================================
    // Response
    // ==================================================

    return res.status(200).json({
      message:
        "Question generated successfully",

      question,

      difficulty:
        interview.difficulty,

      interviewId:
        interview._id,

      currentQuestionIndex:
        interview.currentQuestionIndex,
    });
  } catch (error) {
    console.error(
      "Generate question error:",
      error
    );

    return res.status(500).json({
      message:
        "Failed to generate question",
    });
  }
};


// ======================================================
// SUBMIT AND EVALUATE ANSWERt
// ======================================================

const submitAnswer = async (
  req,
  res
) => {
  try {
    const { answer } =
      req.body;


    // ==================================================
    // Validate answer
    // ==================================================

    if (
      !answer ||
      !answer.trim()
    ) {
      return res.status(400).json({
        message:
          "Answer is required",
      });
    }


    // ==================================================
    // Find interview
    // ==================================================

    const interview =
      await Interview.findOne({
        _id: req.params.id,

        user: req.user.id,
      });

    if (!interview) {
      return res.status(404).json({
        message:
          "Interview not found",
      });
    }


    if (
      interview.status ===
      "completed"
    ) {
      return res.status(400).json({
        message:
          "Interview is already completed",
      });
    }


    if (
      interview.questions.length ===
      0
    ) {
      return res.status(400).json({
        message:
          "No question available",
      });
    }


    // ==================================================
    // Get current question
    // ==================================================

    const currentQuestion =
  interview.questions[
    interview.currentQuestionIndex
  ];

console.log("ANSWER INDEX DIAGNOSTIC:", {
  interviewId: interview._id.toString(),
  currentQuestionIndex: interview.currentQuestionIndex,
  questionsLength: interview.questions.length,
  questionExists: Boolean(currentQuestion),
  questionTexts: interview.questions.map(
    (question) => question.question
  ),
});

if (!currentQuestion) {
  console.log("QUESTION NOT FOUND DETAILS:", {
    interviewId: interview._id.toString(),
    currentQuestionIndex: interview.currentQuestionIndex,
    questionsLength: interview.questions.length,
    questions: interview.questions.map((q) => ({
      question: q.question,
      answer: q.answer,
      skipped: q.skipped,
    })),
  });

  return res.status(400).json({
    message: "Current question not found",
    currentQuestionIndex: interview.currentQuestionIndex,
    questionsLength: interview.questions.length,
  });
}
  


    // ==================================================
    // Prevent duplicate submission
    // ==================================================

    if (currentQuestion.answer) {
      return res.status(400).json({
        message:
          "This question has already been answered",
      });
    }


    // ==================================================
    // Prevent answering skipped question
    // ==================================================

    if (
      currentQuestion.skipped
    ) {
      return res.status(400).json({
        message:
          "This question has already been skipped",
      });
    }


    // ==================================================
    // Check repeated answer
    // ==================================================

    const normalizedCurrentAnswer =
      normalizeAnswer(answer);

    const repeatedAnswer =
      interview.questions.some(
        (question, index) => {
          if (
            index ===
            interview.currentQuestionIndex
          ) {
            return false;
          }

          if (
            !question.answer ||
            question.skipped
          ) {
            return false;
          }

          return (
            normalizeAnswer(
              question.answer
            ) ===
            normalizedCurrentAnswer
          );
        }
      );


    // ==================================================
    // Save current answer
    // ==================================================

    currentQuestion.answer =
      answer.trim();

    currentQuestion.repeatedAnswer =
      repeatedAnswer;


    // ==================================================
    // IMPORTANT:
    // Build previous context WITHOUT current answer
    // ==================================================

    const previousInterviewContext =
      interview.questions
        .filter(
          (question, index) =>
            index !==
              interview.currentQuestionIndex &&
            question.answer &&
            question.answer.trim() !==
              "" &&
            !question.skipped
        )
        .map((question) => ({
          question:
            question.question,

          answer:
            question.answer,

          score:
            question.score,

          feedback:
            question.feedback,

          difficulty:
            question.difficulty,

          topic:
            question.topic,
        }));


    console.log(
      "Previous context for evaluation:",
      JSON.stringify(
        previousInterviewContext,
        null,
        2
      )
    );


    // ==================================================
    // Evaluate CURRENT answer
    // ==================================================

    const evaluation =
      await evaluateAnswer(
        currentQuestion.question,

        currentQuestion.answer,

        currentQuestion.difficulty,

        previousInterviewContext
      );


    // ==================================================
    // Save evaluation
    // ==================================================

    currentQuestion.score =
      evaluation.score;

    currentQuestion.feedback =
      evaluation.feedback;


    // ==================================================
    // Update total score
    // ==================================================

    interview.totalScore +=
      evaluation.score;


    // ==================================================
    // Store previous difficulty
    // ==================================================

    const previousDifficulty =
      interview.difficulty;


    // ==================================================
    // ADAPTIVE DIFFICULTY
    // ==================================================

    if (
      evaluation.score >= 8
    ) {
      if (
        interview.difficulty ===
        "easy"
      ) {
        interview.difficulty =
          "medium";
      } else if (
        interview.difficulty ===
        "medium"
      ) {
        interview.difficulty =
          "hard";
      }
    } else if (
      evaluation.score <= 3
    ) {
      if (
        interview.difficulty ===
        "hard"
      ) {
        interview.difficulty =
          "medium";
      } else if (
        interview.difficulty ===
        "medium"
      ) {
        interview.difficulty =
          "easy";
      }
    }


    // ==================================================
    // Move to next question
    // ==================================================

    interview.currentQuestionIndex +=
      1;


    // ==================================================
    // Build UPDATED context
    // Current answer is now intentionally included
    // for follow-up generation.
    // ==================================================

    const updatedInterviewContext =
      buildInterviewContext(
        interview
      );


    // ==================================================
    // Generate follow-up for strong answer
    // ==================================================

    let followUpQuestion =
      null;

    if (
      evaluation.score >= 8
    ) {
      try {
        followUpQuestion =
          await generateFollowUpQuestion(
            currentQuestion.question,

            currentQuestion.answer,

            interview.difficulty,

            updatedInterviewContext
          );


        // ==================================================
        // Prevent duplicate follow-up
        // ==================================================

        if (
          followUpQuestion
        ) {
          const normalizedFollowUp =
            followUpQuestion
              .trim()
              .toLowerCase();

          const duplicate =
            interview.questions.some(
              (question) =>
                question.question
                  .trim()
                  .toLowerCase() ===
                normalizedFollowUp
            );

          if (duplicate) {
            console.log(
              "Generated follow-up was a duplicate. Ignoring it."
            );

            followUpQuestion =
              null;
          }
        }


        // ==================================================
        // Insert follow-up
        // ==================================================

        if (
          followUpQuestion
        ) {
          interview.questions.splice(
            interview.currentQuestionIndex,

            0,

            {
              question:
                followUpQuestion,

              difficulty:
                interview.difficulty,

              topic:
                currentQuestion.topic ||
                "general",
            }
          );

          interview.questionsAsked +=
            1;
        } else {
          console.log(
            "Follow-up question could not be generated. Continuing interview."
          );
        }
      } catch (
        followUpError
      ) {
        console.error(
          "Follow-up generation failed:",
          followUpError.message
        );

        followUpQuestion =
          null;
      }
    }


    // ==================================================
    // Save interview
    // ==================================================

    await interview.save();


    // ==================================================
    // Response
    // ==================================================

    return res.status(200).json({
      message:
        "Answer evaluated successfully",

      question:
        currentQuestion.question,

      answer:
        currentQuestion.answer,

      score:
        currentQuestion.score,

      feedback:
        currentQuestion.feedback,

      repeatedAnswer:
        currentQuestion.repeatedAnswer,

      previousDifficulty,

      newDifficulty:
        interview.difficulty,

      difficulty:
        interview.difficulty,

      totalScore:
        interview.totalScore,

      nextQuestion:
        followUpQuestion,

      followUpQuestion,

      nextQuestionIndex:
        interview.currentQuestionIndex,

      interviewId:
        interview._id,
    });
  } catch (error) {
    console.error(
      "Submit answer error:",
      error
    );

    return res.status(500).json({
      message:
        "Failed to evaluate answer",
    });
  }
};


// ======================================================
// SKIP CURRENT QUESTION
// ======================================================

const skipQuestion = async (
  req,
  res
) => {
  try {
    const interview =
      await Interview.findOne({
        _id: req.params.id,

        user: req.user.id,
      });

    if (!interview) {
      return res.status(404).json({
        message:
          "Interview not found",
      });
    }


    if (
      interview.status ===
      "completed"
    ) {
      return res.status(400).json({
        message:
          "Interview is already completed",
      });
    }


    if (
      interview.questions.length ===
      0
    ) {
      return res.status(400).json({
        message:
          "No question available",
      });
    }


    const currentQuestion =
      interview.questions[
        interview.currentQuestionIndex
      ];

    if (!currentQuestion) {
      return res.status(400).json({
        message:
          "Current question not found",
      });
    }


    if (
      currentQuestion.answer
    ) {
      return res.status(400).json({
        message:
          "This question has already been answered",
      });
    }


    if (
      currentQuestion.skipped
    ) {
      return res.status(400).json({
        message:
          "This question has already been skipped",
      });
    }


    // ==================================================
    // Mark skipped
    // ==================================================

    currentQuestion.skipped =
      true;

    currentQuestion.answer =
      "";

    currentQuestion.score =
      0;

    currentQuestion.feedback =
      "Question skipped by candidate.";


    // ==================================================
    // Increase skipped count
    // ==================================================

    interview.questionsSkipped +=
      1;


    // ==================================================
    // Move to next question
    // ==================================================

    interview.currentQuestionIndex +=
      1;


    await interview.save();


    return res.status(200).json({
      message:
        "Question skipped successfully",

      question:
        currentQuestion.question,

      skipped: true,

      questionsSkipped:
        interview.questionsSkipped,

      nextQuestionIndex:
        interview.currentQuestionIndex,

      difficulty:
        interview.difficulty,

      interviewId:
        interview._id,
    });
  } catch (error) {
    console.error(
      "Skip question error:",
      error
    );

    return res.status(500).json({
      message:
        "Failed to skip question",
    });
  }
};


// ======================================================
// GET ALL PREVIOUS INTERVIEWS
// ======================================================

const getInterviews = async (
  req,
  res
) => {
  try {
    const interviews =
      await Interview.find({
        user: req.user.id,
      })
        .sort({
          createdAt: -1,
        })
        .select(
          "_id title difficulty status totalScore questionsAsked questionsSkipped createdAt updatedAt"
        );

    return res.status(200).json({
      interviews,
    });
  } catch (error) {
    console.error(
      "Get interviews error:",
      error
    );

    return res.status(500).json({
      message:
        "Server error",
    });
  }
};


// ======================================================
// GET SINGLE INTERVIEW
// ======================================================

const getInterview = async (
  req,
  res
) => {
  try {
    const interview =
      await Interview.findOne({
        _id: req.params.id,

        user: req.user.id,
      });

    if (!interview) {
      return res.status(404).json({
        message:
          "Interview not found",
      });
    }

    return res.status(200).json({
      interview,
    });
  } catch (error) {
    console.error(
      "Get interview error:",
      error
    );

    return res.status(500).json({
      message:
        "Server error",
    });
  }
};


// ======================================================
// COMPLETE INTERVIEW
// ======================================================

const completeInterview = async (
  req,
  res
) => {
  try {
    const interview =
      await Interview.findOne({
        _id: req.params.id,

        user: req.user.id,
      });

    if (!interview) {
      return res.status(404).json({
        message:
          "Interview not found",
      });
    }


    if (
      interview.status ===
      "completed"
    ) {
      return res.status(400).json({
        message:
          "Interview is already completed",
      });
    }


    // ==================================================
    // Answered questions
    // ==================================================

    const answeredQuestions =
      interview.questions.filter(
        (question) =>
          question.answer &&
          question.answer.trim() !==
            "" &&
          !question.skipped
      );


    // ==================================================
    // Skipped questions
    // ==================================================

    const skippedQuestions =
      interview.questions.filter(
        (question) =>
          question.skipped
      );


    // ==================================================
    // Average score
    // ==================================================

    const averageScore =
      answeredQuestions.length > 0
        ? Number(
            (
              answeredQuestions.reduce(
                (
                  total,
                  question
                ) =>
                  total +
                  question.score,
                0
              ) /
              answeredQuestions.length
            ).toFixed(2)
          )
        : 0;


    // ==================================================
    // Difficulty progression
    // ==================================================

    const difficultyProgression =
      interview.questions.map(
        (
          question,
          index
        ) => ({
          questionNumber:
            index + 1,

          question:
            question.question,

          difficulty:
            question.difficulty,

          score:
            question.score,

          skipped:
            question.skipped,

          repeatedAnswer:
            question.repeatedAnswer,
        })
      );


    // ==================================================
    // Difficulty count
    // ==================================================

    const difficultyCount = {
      easy:
        interview.questions.filter(
          (question) =>
            question.difficulty ===
            "easy"
        ).length,

      medium:
        interview.questions.filter(
          (question) =>
            question.difficulty ===
            "medium"
        ).length,

      hard:
        interview.questions.filter(
          (question) =>
            question.difficulty ===
            "hard"
        ).length,
    };


    // ==================================================
    // Repeated answers
    // ==================================================

    const repeatedAnswers =
      interview.questions.filter(
        (question) =>
          question.repeatedAnswer
      ).length;


    // ==================================================
    // Performance level
    // ==================================================

    let performanceLevel =
      "Needs Improvement";

    if (
      averageScore >= 8
    ) {
      performanceLevel =
        "Excellent";
    } else if (
      averageScore >= 6
    ) {
      performanceLevel =
        "Good";
    } else if (
      averageScore >= 4
    ) {
      performanceLevel =
        "Average";
    }


    // ==================================================
    // Mark completed
    // ==================================================

    interview.status =
      "completed";

    await interview.save();


    // ==================================================
    // Final report
    // ==================================================

    return res.status(200).json({
      message:
        "Interview completed successfully",

      report: {
        interviewId:
          interview._id,

        totalScore:
          interview.totalScore,

        averageScore,

        performanceLevel,

        totalQuestions:
          interview.questions.length,

        questionsAnswered:
          answeredQuestions.length,

        questionsSkipped:
          skippedQuestions.length,

        repeatedAnswers,

        difficultyCount,

        difficultyProgression,

        completedAt:
          new Date(),
      },
    });
  } catch (error) {
    console.error(
      "Complete interview error:",
      error
    );

    return res.status(500).json({
      message:
        "Failed to complete interview",
    });
  }
};


// ======================================================
// EXPORT CONTROLLERS
// ======================================================

module.exports = {
  startInterview,

  generateFirstQuestion,

  submitAnswer,

  skipQuestion,

  getInterviews,

  getInterview,

  completeInterview,
};