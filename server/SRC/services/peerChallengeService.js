
const groq = require("../config/groq");

const MODEL = "openai/gpt-oss-20b";

// Parse JSON returned by the AI, including optional Markdown fences.
const parseAIResponse = (content) => {
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("AI returned an empty response.");
  }

  const cleaned = content
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start === -1 || end === -1 || end < start) {
    throw new Error("AI did not return a valid JSON object.");
  }

  return JSON.parse(cleaned.slice(start, end + 1));
};

// Generate one interview challenge.
const generatePeerChallenge = async ({
  category,
  difficulty = "medium",
}) => {
  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: `
You are an AI interview challenge generator.

Generate one realistic interview preparation challenge.

Return ONLY a JSON object with this structure:
{
  "title": "",
  "description": "",
  "question": "",
  "correctAnswer": ""
}

Rules:
- Match the selected category and difficulty.
- Categories: HR, Technical, Aptitude, Domain-Specific.
- Keep the question clear and suitable for interviews.
- Provide an accurate, useful reference answer.
- Generate exactly one question.
- All four fields must be non-empty strings.
- Return JSON only.
          `,
        },
        {
          role: "user",
          content: JSON.stringify({ category, difficulty }),
        },
      ],
      temperature: 0.3,
    });

    const result = parseAIResponse(
      completion.choices?.[0]?.message?.content
    );

    for (const field of [
      "title",
      "description",
      "question",
      "correctAnswer",
    ]) {
      if (
        typeof result[field] !== "string" ||
        !result[field].trim()
      ) {
        throw new Error(`AI returned an invalid ${field}.`);
      }

      result[field] = result[field].trim();
    }

    return result;
  } catch (error) {
    console.error("Generate peer challenge error:", error.message);
    throw new Error("Failed to generate peer challenge.");
  }
};

// Evaluate a candidate's answer.
const evaluatePeerChallenge = async ({
  question,
  correctAnswer,
  userAnswer,
}) => {
  if (
    typeof question !== "string" ||
    !question.trim() ||
    typeof correctAnswer !== "string" ||
    !correctAnswer.trim() ||
    typeof userAnswer !== "string" ||
    !userAnswer.trim()
  ) {
    throw new Error("Question, reference answer, and candidate answer are required.");
  }

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: `
You are a fair technical interview evaluator.

Evaluate the candidate answer against the question and reference answer.
Award partial credit for correct reasoning, even if the answer is incomplete.
Do not award a high score for irrelevant or incorrect content.

Return ONLY this JSON structure:
{
  "score": 0,
  "feedback": ""
}

Rules:
- Score must be a number from 0 to 100.
- Feedback must be a concise, useful string.
- Return JSON only.
          `,
        },
        {
          role: "user",
          content: JSON.stringify({
            question,
            referenceAnswer: correctAnswer,
            candidateAnswer: userAnswer,
          }),
        },
      ],
      temperature: 0.2,
    });

    const result = parseAIResponse(
      completion.choices?.[0]?.message?.content
    );

    const score = Number(result.score);

    if (
      !Number.isFinite(score) ||
      score < 0 ||
      score > 100 ||
      typeof result.feedback !== "string" ||
      !result.feedback.trim()
    ) {
      throw new Error("AI returned an invalid evaluation.");
    }

    return {
      score,
      feedback: result.feedback.trim(),
    };
  } catch (error) {
    console.error("Evaluate peer challenge error:", error.message);
    throw new Error("Failed to evaluate peer challenge.");
  }
};

module.exports = {
  generatePeerChallenge,
  evaluatePeerChallenge,
};