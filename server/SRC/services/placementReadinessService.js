const groq = require("../config/groq");

const generatePlacementRecommendations = async ({
  resume,
  interviewScore,
  skillAssessment,
  candidateType,
}) => {
  const resumeSkills = resume?.analysis?.skills || [];
  const missingSkills = resume?.analysis?.missingSkills || [];
  const strengths = resume?.analysis?.strengths || [];
  const skillData = skillAssessment?.skills || [];

  const fallback = {
    weakTechnicalAreas: [],
    communicationGaps: [],
    missingIndustrySkills: [],
    personalizedRoadmap: [],
    technologyRecommendations: [],
    projectRecommendations: [],
    certificationRecommendations: [],
    interviewTopicRecommendations: [],
  };

  try {
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: `
You are an AI Placement Readiness Advisor.
Analyze the candidate's resume, interview performance,
and skill assessment.

Return ONLY a valid JSON object with exactly these keys:
${JSON.stringify(fallback)}

Rules:
- Identify weaknesses supported by the supplied data.
- Identify communication gaps only when supported by evidence.
- Recommend relevant industry skills, technologies, projects,
  certifications, interview topics, and a practical roadmap.
- Consider the candidate type.
- Do not invent candidate experience or qualifications.
- Use concise, actionable recommendations.
- Return JSON only, without Markdown fences.
          `,
        },
        {
          role: "user",
          content: JSON.stringify({
            candidateType,
            resumeSkills,
            missingSkills,
            strengths,
            interviewScore,
            skillAssessment: skillData,
          }),
        },
      ],
      temperature: 0.3,
    });

    const aiResponse = completion.choices?.[0]?.message?.content;

    if (!aiResponse || typeof aiResponse !== "string") {
      throw new Error("The AI returned an empty recommendation response.");
    }

    const cleanedResponse = aiResponse
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const start = cleanedResponse.indexOf("{");
    const end = cleanedResponse.lastIndexOf("}");

    if (start === -1 || end <= start) {
      throw new Error("The AI response did not contain a JSON object.");
    }

    const parsed = JSON.parse(cleanedResponse.slice(start, end + 1));

    // Ensure every expected field is an array.
    const result = {};

    for (const key of Object.keys(fallback)) {
      result[key] = Array.isArray(parsed[key]) ? parsed[key] : [];
    }

    return result;
  } catch (error) {
    console.error("Placement recommendation error:", error.message);

    // Keep the API usable if AI generation or parsing fails.
    return fallback;
  }
};

module.exports = {
  generatePlacementRecommendations,
};