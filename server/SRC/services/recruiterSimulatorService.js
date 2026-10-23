const groq = require("../config/groq");

const generateRecruiterSimulation = async ({
  company,
  candidateProfile = "",
}) => {
  const completion = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",

    messages: [
      {
        role: "system",
        content: `
You are an AI Recruiter Simulator.

Create a realistic technical interview simulation based on the selected company.

Company interview style:
- Google: algorithms, problem solving, data structures, system design, technical depth.
- Amazon: data structures, algorithms, system design, scalability, practical problem solving, ownership.
- Microsoft: algorithms, coding, system design, software engineering, problem solving.
- TCS: programming fundamentals, aptitude, technical basics, projects, communication.
- Infosys: programming fundamentals, technical basics, projects, problem solving, communication.
- Startup: practical development, projects, debugging, problem solving, adaptability.

Return ONLY valid JSON.

Use exactly this structure:

{
  "interviewStyle": "",
  "focusAreas": [],
  "difficulty": "medium",
  "evaluationCriteria": [],
  "questions": [],
  "expectedStandard": ""
}

Rules:
- Generate exactly 5 interview questions.
- Questions must match the selected company.
- Questions can be coding, technical, system design, problem solving, or company-relevant topics.
- Return questions as plain strings only.
- Do NOT return question objects.
- Do NOT include type, description, or expectedOutput fields inside questions.
- Return JSON only.
        `,
      },
      {
        role: "user",
        content: `
Selected Company:
${company}

Candidate Profile:
${candidateProfile}
        `,
      },
    ],

    temperature: 0.3,
  });

  const aiResponse = completion.choices[0].message.content;

  const cleanedResponse = aiResponse
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  const result = JSON.parse(cleanedResponse);

  result.questions = (result.questions || []).map((question) => {
    if (typeof question === "string") {
      return question;
    }

    if (question && typeof question === "object") {
      return (
        question.description ||
        question.question ||
        JSON.stringify(question)
      );
    }

    return String(question);
  });

  return result;
};
const evaluateRecruiterAnswers = async ({
  company,
  questions,
  answers,
  evaluationCriteria = [],
  expectedStandard = "",
}) => {
  if (
    !Array.isArray(questions) ||
    !Array.isArray(answers) ||
    questions.length === 0 ||
    questions.length !== answers.length
  ) {
    throw new Error(
      "Questions and answers must be non-empty arrays of equal length."
    );
  }

  if (
    answers.some(
      (answer) => typeof answer !== "string" || !answer.trim()
    )
  ) {
    throw new Error("Every question must have a non-empty answer.");
  }

  const completion = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages: [
      {
        role: "system",
        content: `
You are a fair AI recruiter evaluating a candidate's interview.

Evaluate answers against the selected company's interview expectations,
the supplied evaluation criteria, and the expected standard.
Award credit for correct and relevant information.

Return only a JSON object with this exact structure:
{
  "performanceScore": 0,
  "feedback": [],
  "meetsExpectedStandard": false
}

Rules:
- performanceScore must be an integer from 0 to 100.
- feedback must contain one specific feedback item per answer.
- meetsExpectedStandard must be true or false.
- Do not invent candidate experience.
- Return valid JSON only, without Markdown.
        `,
      },
      {
        role: "user",
        content: JSON.stringify({
          company,
          questionsAndAnswers: questions.map((question, index) => ({
            question,
            answer: answers[index],
          })),
          evaluationCriteria,
          expectedStandard,
        }),
      },
    ],
    temperature: 0.1,
  });

  const content = completion.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new Error("The AI returned an empty evaluation.");
  }

  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start === -1 || end < start) {
    throw new Error("The AI returned invalid JSON.");
  }

  const result = JSON.parse(content.slice(start, end + 1));

  const performanceScore = Number(result.performanceScore);

  if (
    !Number.isFinite(performanceScore) ||
    performanceScore < 0 ||
    performanceScore > 100 ||
    !Number.isInteger(performanceScore)
  ) {
    throw new Error("The AI returned an invalid performance score.");
  }

  if (
    !Array.isArray(result.feedback) ||
    result.feedback.length !== answers.length ||
    result.feedback.some((item) => typeof item !== "string")
  ) {
    throw new Error("The AI returned invalid answer feedback.");
  }

  if (typeof result.meetsExpectedStandard !== "boolean") {
    throw new Error("The AI returned an invalid expected-standard result.");
  }

  return {
    performanceScore,
    feedback: result.feedback,
    meetsExpectedStandard: result.meetsExpectedStandard,
  };
};

module.exports = {
  generateRecruiterSimulation,
evaluateRecruiterAnswers,
};