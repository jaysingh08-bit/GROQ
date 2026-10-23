const groq = require("../config/groq");

const generateSkillQuestions = async (category, skills) => {
  try {
    const skillList = skills.join(", ");

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",

      messages: [
        {
          role: "system",
          content: `
You are an expert technical assessment creator.

Create skill assessment questions for a candidate.

Return ONLY valid JSON.

Use exactly this format:

{
  "questions": [
    {
      "skill": "",
      "question": "",
      "difficulty": "easy"
    }
  ]
}

Rules:
- Generate 5 questions.
- Cover the provided skills.
- Questions should test practical understanding.
- Use difficulty levels: easy, medium, hard.
- Do not repeat questions.
- Keep questions clear and suitable for an interview.
- Return JSON only.
          `,
        },
        {
          role: "user",
          content: `
Category: ${category}

Skills:
${skillList}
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

    return JSON.parse(cleanedResponse);
  } catch (error) {
    console.error("Generate skill questions error:", error);
    throw error;
  }
};
const evaluateSkillAnswer = async (
  skill,
  question,
  answer
) => {
  try {
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",

      messages: [
        {
          role: "system",
          content: `
You are an expert technical interviewer.

Evaluate the candidate's answer.

Return ONLY valid JSON.

Use exactly this format:

{
  "score": 0,
  "level": "Beginner",
  "feedback": "",
  "strengths": [],
  "improvements": []
}

Rules:

1. score must be between 0 and 100.
2. level must be Beginner, Intermediate, or Advanced.
3. Give concise and useful feedback.
4. Identify what the candidate explained correctly.
5. Identify what the candidate should improve.
6. Evaluate based on technical correctness, clarity,
   completeness, and practical understanding.
7. Return JSON only.
          `,
        },
        {
          role: "user",
          content: `
Skill: ${skill}

Question:
${question}

Candidate Answer:
${answer}
          `,
        },
      ],

      temperature: 0.2,
    });

    const aiResponse = completion.choices[0].message.content;

    const cleanedResponse = aiResponse
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    return JSON.parse(cleanedResponse);
  } catch (error) {
    console.error("Evaluate skill answer error:", error);
    throw error;
  }
};
module.exports = {
  generateSkillQuestions,
  evaluateSkillAnswer,
};