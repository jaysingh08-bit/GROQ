"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API =
  (process.env.NEXT_PUBLIC_API_URL ||
    "https://groq-backend-8wmu.onrender.com") +
  "/api/recruiter-simulator";

type Simulation = {
  _id?: string;
  company?: string;
  questions?: string[];
  [key: string]: unknown;
};

type SimulationResult = {
  message?: string;
  score?: number;
  feedback?: string | string[];
  evaluation?: string;
  results?: unknown;
  simulation?: Simulation;
  [key: string]: unknown;
};

export default function RecruiterSimulatorPage() {
  const router = useRouter();

  const [company, setCompany] = useState("Google");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [questions, setQuestions] = useState("");
  const [answers, setAnswers] = useState("");
  const [simulationId, setSimulationId] = useState("");
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendRequest(
    path: string,
    body: Record<string, unknown>
  ): Promise<SimulationResult> {
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/login");
      throw new Error("Please log in first.");
    }

    let response: Response;

    try {
      response = await fetch(`${API}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
    } catch {
      throw new Error(
        "Cannot connect to the backend. Check the API URL and backend status."
      );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || data.error || `Request failed (${response.status}).`
      );
    }

    return data as SimulationResult;
  }

  async function createSimulation(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    setSimulationId("");
    setQuestions("");
    setAnswers("");

    try {
      const data = await sendRequest("/create", {
        company,
        jobTitle: jobTitle.trim(),
        jobDescription: jobDescription.trim(),
        resumeText: resumeText.trim(),
      });

      const id = data.simulation?._id;

      if (typeof id !== "string" || !id) {
        throw new Error(
          "Simulation response did not contain a simulation ID."
        );
      }

      const generatedQuestions = data.simulation?.questions;

      if (
        !Array.isArray(generatedQuestions) ||
        generatedQuestions.length === 0 ||
        !generatedQuestions.every(
          (question) => typeof question === "string"
        )
      ) {
        throw new Error(
          "Simulation was created, but no interview questions were returned."
        );
      }

      setSimulationId(id);
      setQuestions(generatedQuestions.join("\n"));
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create simulation."
      );
    } finally {
      setLoading(false);
    }
  }

  async function evaluateSimulation(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      if (!simulationId) {
        throw new Error("Please create a simulation first.");
      }

      const parsedQuestions = questions
        .split("\n")
        .map((question) => question.trim())
        .filter(Boolean);

      const parsedAnswers = answers.split("\n");

      if (
        parsedQuestions.length === 0 ||
        parsedQuestions.length !== parsedAnswers.length ||
        parsedAnswers.some((answer) => !answer.trim())
      ) {
        throw new Error(
          `Enter one non-empty answer for each of the ${parsedQuestions.length} questions. Put each answer on its own line, matching the question order.`
        );
      }

      const data = await sendRequest(`/${simulationId}/evaluate`, {
        company,
        jobTitle: jobTitle.trim(),
        jobDescription: jobDescription.trim(),
        resumeText: resumeText.trim(),
        questions: parsedQuestions,
        answers: parsedAnswers.map((answer) => answer.trim()),
      });

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to evaluate answers."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="mb-6 text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold">Recruiter Simulator</h1>

        <p className="mt-2 text-gray-600">
          Practice company-based interviews and review AI-generated feedback.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg bg-red-100 p-4 text-red-800"
          >
            {error}
          </div>
        )}

        <section className="mt-8 rounded-xl border bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold">Interview Details</h2>

          <form onSubmit={createSimulation} className="mt-5 space-y-4">
            <div>
              <label htmlFor="company" className="mb-1 block font-medium">
                Select Company
              </label>
              <select
                id="company"
                required
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                className="w-full rounded-lg border border-gray-300 p-3"
              >
                <option value="Google">Google</option>
                <option value="Amazon">Amazon</option>
                <option value="Microsoft">Microsoft</option>
                <option value="TCS">TCS</option>
                <option value="Infosys">Infosys</option>
              </select>
            </div>

            <div>
              <label htmlFor="jobTitle" className="mb-1 block font-medium">
                Job title
              </label>
              <input
                id="jobTitle"
                required
                value={jobTitle}
                onChange={(event) => setJobTitle(event.target.value)}
                placeholder="e.g. Frontend Developer"
                className="w-full rounded-lg border border-gray-300 p-3"
              />
            </div>

            <div>
              <label
                htmlFor="jobDescription"
                className="mb-1 block font-medium"
              >
                Job description
              </label>
              <textarea
                id="jobDescription"
                required
                rows={4}
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                placeholder="Enter job responsibilities and required skills..."
                className="w-full rounded-lg border border-gray-300 p-3"
              />
            </div>

            <div>
              <label htmlFor="resumeText" className="mb-1 block font-medium">
                Resume text (optional)
              </label>
              <textarea
                id="resumeText"
                rows={4}
                value={resumeText}
                onChange={(event) => setResumeText(event.target.value)}
                placeholder="Paste your resume text here..."
                className="w-full rounded-lg border border-gray-300 p-3"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create Simulation"}
            </button>
          </form>
        </section>

        <section className="mt-8 rounded-xl border bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold">
            Evaluate Interview Answers
          </h2>

          <p className="mt-2 text-sm text-gray-600">
            Your generated questions appear automatically. Enter one answer
            per line, in the same order as the questions.
          </p>

          <form onSubmit={evaluateSimulation} className="mt-5 space-y-4">
            <div>
              <label htmlFor="questions" className="mb-1 block font-medium">
                Interview questions
              </label>
              <textarea
                id="questions"
                required
                rows={9}
                value={questions}
                onChange={(event) => setQuestions(event.target.value)}
                placeholder="Click Create Simulation to generate questions."
                className="w-full rounded-lg border border-gray-300 p-3"
              />
            </div>

            <div>
              <label htmlFor="answers" className="mb-1 block font-medium">
                Your answers
              </label>
              <textarea
                id="answers"
                required
                rows={9}
                value={answers}
                onChange={(event) => setAnswers(event.target.value)}
                placeholder="Type one answer per line, matching each question."
                className="w-full rounded-lg border border-gray-300 p-3"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !simulationId || !questions.trim()}
              className="rounded-lg bg-purple-600 px-5 py-3 font-medium text-white hover:bg-purple-700 disabled:opacity-50"
            >
              {loading ? "Evaluating..." : "Evaluate Answers"}
            </button>
          </form>
        </section>

        {result && (
          <section className="mt-8 rounded-xl border bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-semibold">Simulation Result</h2>

            {result.message && (
              <p className="mt-3">{result.message}</p>
            )}

            {result.score !== undefined && (
              <p className="mt-3 text-2xl font-bold">
                Score: {result.score}
              </p>
            )}

            {result.feedback && (
              <div className="mt-4">
                <h3 className="font-semibold">Feedback</h3>
                <p className="mt-1 whitespace-pre-wrap text-gray-700">
                  {Array.isArray(result.feedback)
                    ? result.feedback.join("\n")
                    : result.feedback}
                </p>
              </div>
            )}

            {result.evaluation && (
              <div className="mt-4">
                <h3 className="font-semibold">Evaluation</h3>
                <p className="mt-1 whitespace-pre-wrap">
                  {result.evaluation}
                </p>
              </div>
            )}

            {result.results !== undefined && (
              <div className="mt-4">
                <h3 className="font-semibold">Detailed Results</h3>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-gray-100 p-4 text-sm">
                  {JSON.stringify(result.results, null, 2)}
                </pre>
              </div>
            )}

            <details className="mt-4">
              <summary className="cursor-pointer font-medium">
                View complete response
              </summary>
              <pre className="mt-3 overflow-x-auto rounded-lg bg-gray-100 p-4 text-sm">
                {JSON.stringify(result, null, 2)}
              </pre>
            </details>
          </section>
        )}
      </div>
    </main>
  );
}