"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
const API =
  (process.env.NEXT_PUBLIC_API_URL ||
    "https://groq-backend-8wmu.onrender.com") +
  "/api/recruiter-simulator";

type SimulationResult = {
  message?: string;
  score?: number;
  feedback?: string;
  evaluation?: string;
  results?: unknown;
  simulation?: Record<string, unknown>;
  [key: string]: unknown;
};

export default function RecruiterSimulatorPage() {
  const router = useRouter();

  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [questions, setQuestions] = useState("");
  const [answers, setAnswers] = useState("");
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendRequest(path: string, body: Record<string, unknown>) {
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/login");
      throw new Error("Please log in first.");
    }

    const response = await fetch(`${API}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "The request failed.");
    }

    return data;
  }

  async function createSimulation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await sendRequest("/create", {
        jobTitle,
        jobDescription,
        resumeText,
      });

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create simulation.");
    } finally {
      setLoading(false);
    }
  }

  async function evaluateSimulation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const parsedAnswers = answers
        .split("\n")
        .map((answer) => answer.trim())
        .filter(Boolean);

      const parsedQuestions = questions
        .split("\n")
        .map((question) => question.trim())
        .filter(Boolean);

      const data = await sendRequest("/evaluate", {
        jobTitle,
        jobDescription,
        resumeText,
        questions: parsedQuestions,
        answers: parsedAnswers,
      });

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to evaluate answers.");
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
          Practice role-based interviews and review AI-generated feedback.
        </p>

        {error && (
          <div className="mt-5 rounded-lg bg-red-100 p-4 text-red-800">
            {error}
          </div>
        )}

        <section className="mt-8 rounded-xl border bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold">Interview Details</h2>

          <form onSubmit={createSimulation} className="mt-5 space-y-4">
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
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label htmlFor="jobDescription" className="mb-1 block font-medium">
                Job description
              </label>
              <textarea
                id="jobDescription"
                required
                rows={4}
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                placeholder="Enter the job responsibilities and required skills..."
                className="w-full rounded-lg border p-3"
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
                className="w-full rounded-lg border p-3"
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
          <h2 className="text-xl font-semibold">Evaluate Interview Answers</h2>
          <p className="mt-2 text-sm text-gray-600">
            Enter one question per line and its corresponding answer on the same
            line number.
          </p>

          <form onSubmit={evaluateSimulation} className="mt-5 space-y-4">
            <div>
              <label htmlFor="questions" className="mb-1 block font-medium">
                Interview questions
              </label>
              <textarea
                id="questions"
                required
                rows={4}
                value={questions}
                onChange={(event) => setQuestions(event.target.value)}
                placeholder={"What is React?\nExplain React hooks."}
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label htmlFor="answers" className="mb-1 block font-medium">
                Your answers
              </label>
              <textarea
                id="answers"
                required
                rows={4}
                value={answers}
                onChange={(event) => setAnswers(event.target.value)}
                placeholder={"React is a JavaScript library...\nHooks let functional components use React features..."}
                className="w-full rounded-lg border p-3"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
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
                  {result.feedback}
                </p>
              </div>
            )}

            {result.evaluation && (
              <p className="mt-3 whitespace-pre-wrap">{result.evaluation}</p>
            )}

            <pre className="mt-4 overflow-x-auto rounded-lg bg-gray-100 p-4 text-sm">
              {JSON.stringify(result, null, 2)}
            </pre>
          </section>
        )}
      </div>
    </main>
  );
}