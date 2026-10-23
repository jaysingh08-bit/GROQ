const Resume = require("../models/resume");
const groq = require("../config/groq");
const { PDFParse } = require("pdf-parse");

// Upload and analyze resume
exports.uploadResume = async (req, res) => {
  try {
    // Check file
    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a PDF resume",
      });
    }

    // Only PDF allowed
    if (req.file.mimetype !== "application/pdf") {
      return res.status(400).json({
        message: "Only PDF files are allowed",
      });
    }

    // Extract text from PDF
    const parser = new PDFParse({
      data: req.file.buffer,
    });

    const pdfData = await parser.getText();

    const resumeText = pdfData.text;

    await parser.destroy();

    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({
        message: "Could not extract text from the resume",
      });
    }

    // Analyze resume using Groq AI
    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",

      messages: [
        {
          role: "system",
          content: `
You are an expert resume analyzer.

Analyze the resume and return ONLY valid JSON.

Use exactly this structure:

{
  "skills": [],

  "education": [
    {
      "institution": "",
      "degree": "",
      "duration": ""
    }
  ],

  "experience": [
    {
      "company": "",
      "role": "",
      "duration": "",
      "description": ""
    }
  ],

  "projects": [
    {
      "name": "",
      "techStack": [],
      "liveLink": "",
      "description": ""
    }
  ],

  "certifications": [],

  "strengths": [],

  "missingSkills": [],

  "summary": ""
}

Rules:

1. skills:
Return technical and professional skills found in the resume.
Return as an array of strings.

2. education:
Return educational qualifications as an array of objects.
Each object must contain:
- institution
- degree
- duration

3. experience:
Return jobs, internships and work experience as an array of objects.
Each object must contain:
- company
- role
- duration
- description

4. projects:
Return projects as an array of objects.
Each object must contain:
- name
- techStack
- liveLink
- description

techStack must be an array of strings.

5. certifications:
Return certifications as an array of strings.

6. strengths:
Return important strengths based on the resume.
Return as an array of strings.

7. missingSkills:
Return useful industry skills that appear to be missing.
Return as an array of strings.

8. summary:
Return a short overall summary of the candidate.

Important:
- Return valid JSON only.
- Do not use markdown.
- Do not add explanations outside the JSON.
- Do not use code fences.
          `,
        },

        {
          role: "user",
          content: resumeText,
        },
      ],

      temperature: 0.2,
    });

    // Get AI response
    const aiResponse = completion.choices[0].message.content;

    // Remove markdown code fences if AI adds them
    const cleanedResponse = aiResponse
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    let analysis;

    // Convert AI response into JavaScript object
    try {
      analysis = JSON.parse(cleanedResponse);
    } catch (error) {
      console.error("AI JSON parsing error:", error.message);

      console.error("AI response:", aiResponse);

      return res.status(500).json({
        message: "AI returned invalid analysis data",
      });
    }

    // Save resume and analysis in MongoDB
    const resume = await Resume.create({
      user: req.user.id,
      fileName: req.file.originalname,
      resumeText,
      analysis,
      analyzedAt: new Date(),
    });

    // Send successful response
    return res.status(201).json({
      message: "Resume uploaded and analyzed successfully",
      resumeId: resume._id,
      fileName: resume.fileName,
      analysis: resume.analysis,
    });
  } catch (error) {
    console.error("Resume analysis error:", error);

    return res.status(500).json({
      message: "Failed to analyze resume",

    });
  }
};
// Get user's resume analysis
exports.getResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    if (!resume) {
      return res.status(404).json({
        message: "No resume found",
      });
    }

    return res.status(200).json({
      message: "Resume retrieved successfully",
      resume,
    });
  } catch (error) {
    console.error("Get resume error:", error);

    return res.status(500).json({
      message: "Failed to retrieve resume",

    });
  }
};
