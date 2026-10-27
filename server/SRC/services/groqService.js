
const groq = require("../config/groq");

const MODEL = "openai/gpt-oss-20b";

// Remove surrounding quotes and common AI prefixes.
const cleanQuestion = (value) => {
  if (typeof value !== "string") return "";

  return value
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/^(question|follow-up question)\s*:\s*/i, "")
    .replace(/^\d+[\).]\s*/, "")
    .trim();
};
const finalizeQuestion = (value) => {
  const cleaned = cleanQuestion(value);

  if (!cleaned) return "";

  // Keep only the first question if the AI returns extra text.
  const questionEnd = cleaned.search(/[?]/);

  if (questionEnd !== -1) {
    return cleaned.slice(0, questionEnd + 1).trim();
  }

  return cleaned;
};

// Reject obviously incomplete or excessively short questions.
const isCompleteQuestion = (question) => {
  if (!question || question.length < 20) return false;

  const words = question.split(/\s+/);

  if (words.length < 5) return false;

  // Reject common truncation endings, including the reported
  // "what does" example.
  const incompleteEnding =
    /\b(a|an|the|and|or|but|to|of|for|with|in|on|at|by|from|is|are|was|were|be|been|being|does|do|did|what|which|who|how|when|where|why|that|if|because|such as|including)\s*[?.!]*$/i;

  if (incompleteEnding.test(question)) return false;

  return true;
};

const buildContextText = (context = []) => {
  if (!context.length) return "No previous interview context.";

  return context
    .map(
      (item, index) => `
Question ${index + 1}: ${item.question}
Candidate answer: ${item.answer || "No answer"}
Score: ${item.score ?? "Not scored"}/10
Feedback: ${item.feedback || "No feedback"}
Difficulty: ${item.difficulty || "unknown"}
`
    )
    .join("\n");
};

// ==========================================
// GENERATE INTERVIEW QUESTION
// ==========================================
const generateQuestion = async (
  difficulty,
  topic = "programming",
  previousQuestions = [],
  interviewContext = []
) => {
  const maxAttempts = 3;

  const previousQuestionText = previousQuestions.length
    ? previousQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")
    : "No previous questions.";

  const contextText = buildContextText(interviewContext);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`Generating question. Attempt ${attempt}/${maxAttempts}`);

      const response = await groq.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: `
You are an expert technical interviewer.

Generate exactly ONE complete technical interview question.

Topic: ${topic}
Difficulty: ${difficulty}

Previous interview context:
${contextText}

Questions already asked:
${previousQuestionText}

Rules:
- Return only the question, in plain text.
- Do not provide an answer or explanation.
- Do not number the question or use markdown.
- The question must be complete and end naturally.
- Never repeat an earlier question.
- Match the requested difficulty.
- Use the candidate's previous performance and context when relevant.
- Do not stop mid-sentence.
`,
          },
          {
            role: "user",
            content: `Generate one complete ${difficulty}-difficulty interview question about ${topic}.`,
          },
        ],
        temperature: 0.5,
        max_completion_tokens: 300,
      });

      const raw = response.choices?.[0]?.message?.content;
      const question = finalizeQuestion(raw);

      console.log("Generated question:", question);

      if (!isCompleteQuestion(question)) {
        console.warn("Incomplete question rejected; retrying.");
        continue;
      }

      const normalize = (text) =>
        text.toLowerCase().replace(/[^\w\s]/g, "").replace(/\s+/g, " ").trim();

      const duplicate = previousQuestions.some(
        (previous) => normalize(previous) === normalize(question)
      );

      if (duplicate) {
        console.warn("Duplicate question rejected; retrying.");
        continue;
      }

      return question;
    } catch (error) {
      console.error(
        `Question generation attempt ${attempt} failed:`,
        error.message
      );
    }
  }

  throw new Error("Could not generate a complete, unique interview question.");
};

// ==========================================
// GENERATE FOLLOW-UP QUESTION
// ==========================================
const generateFollowUpQuestion = async (
  previousQuestion,
  previousAnswer,
  difficulty,
  interviewContext = []
) => {
  const maxAttempts = 3;
  const contextText = buildContextText(interviewContext);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`Generating follow-up. Attempt ${attempt}/${maxAttempts}`);

      const response = await groq.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: `
You are an expert technical interviewer.
Generate exactly ONE complete follow-up question.

Difficulty: ${difficulty}
Previous interview context:
${contextText}

Rules:
- Return only one complete question in plain text.
- Do not provide an answer or explanation.
- Do not use markdown or prefixes.
- Relate directly to the previous question and candidate's answer.
- Explore deeper understanding without changing to an unrelated topic.
- Do not stop mid-sentence.
`,
          },
          {
            role: "user",
            content: `
Previous question: ${previousQuestion}
Candidate answer: ${previousAnswer}

Generate one complete follow-up question.
`,
          },
        ],
        temperature: 0.5,
        max_completion_tokens: 300,
      });

      const question = finalizeQuestion(
        response.choices?.[0]?.message?.content
      );

      console.log("Generated follow-up:", question);

      if (isCompleteQuestion(question)) {
        return question;
      }

      console.warn("Incomplete follow-up rejected; retrying.");
    } catch (error) {
      console.error(
        `Follow-up attempt ${attempt} failed:`,
        error.message
      );
    }
  }

  return null;
};

// ==========================================
// EVALUATE ANSWER
// ==========================================
const evaluateAnswer = async (
  question,
  answer,
  difficulty = "easy",
  interviewContext = []
) => {
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("A non-empty answer is required for evaluation.");
  }

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content:
            'Evaluate technical interview answers fairly. Return only a JSON object like {"score": 8, "feedback": "Specific feedback"}. Score must be a number from 0 to 10. Give credit for correct information in non-empty answers. Do not use Markdown.'
        },
        {
          role: "user",
          content: JSON.stringify({
            question,
            candidateAnswer: answer,
            difficulty,
            previousInterviewContext : interviewContext
          })
        }
      ],
      temperature: 0.1,
      max_completion_tokens: 500
    });

    const content = response.choices?.[0]?.message?.content?.trim();

    console.log("Groq evaluation response:", content);

    if (!content) {
      throw new Error("Groq returned an empty evaluation response.");
    }

    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");

    if (start === -1 || end === -1 || end < start) {
      throw new Error("Groq did not return a JSON object.");
    }

    const result = JSON.parse(content.slice(start, end + 1));
    const score = Number(result.score);
    const feedback =
      typeof result.feedback === "string" ? result.feedback.trim() : "";

    if (!Number.isFinite(score) || score < 0 || score > 10) {
      throw new Error("Groq returned an invalid score.");
    }

    if (!feedback) {
      throw new Error("Groq returned empty feedback.");
    }

    return { score, feedback };
  } catch (error) {
    console.error("Groq evaluation error:", error.message);
    throw new Error("Failed to evaluate answer.");
  }
};

module.exports = {
  generateQuestion,
  generateFollowUpQuestion,
  evaluateAnswer
};

module.exports = {
  generateQuestion,
  generateFollowUpQuestion,
  evaluateAnswer,
};
