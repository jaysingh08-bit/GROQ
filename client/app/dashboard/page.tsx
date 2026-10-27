"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://groq-backend-8wmu.onrender.com";
  
type Interview = {
  _id: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  status: "not_started" | "in_progress" | "completed";
  totalScore: number;
  questionsAsked: number;
  questionsSkipped: number;
  createdAt: string;
  updatedAt: string;
};

type Evaluation = {
  score: number;
  feedback: string;
  difficulty?: string;
  newDifficulty?: string;
  previousDifficulty?: string;
  totalScore?: number;
  repeatedAnswer?: boolean;
  nextQuestion?: string | null;
  followUpQuestion?: string | null;
};

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [interview, setInterview] = useState<any>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] =
    useState<Evaluation | null>(null);

  const [loading, setLoading] = useState(false);
  const [questionLoading, setQuestionLoading] =
    useState(false);
  const [answerLoading, setAnswerLoading] =
    useState(false);
  const [skipLoading, setSkipLoading] = useState(false);
  const [completeLoading, setCompleteLoading] =
    useState(false);

  const [error, setError] = useState("");
  const [history, setHistory] = useState<Interview[]>([]);
  const [historyLoading, setHistoryLoading] =
    useState(true);

  // Load user and interview history
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/");
      return;
    }

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        console.log("Could not read stored user");
      }
    }

    void loadInterviewHistory();
  }, [router]);

  // Load previous interviews
  const loadInterviewHistory = async () => {
    try {
      setHistoryLoading(true);

      const token = localStorage.getItem("token");

      if (!token) {
        return;
      }

      const response = await fetch(`${API_URL}/api/interview/`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load interview history"
        );
      }

      setHistory(data.interviews || []);
    } catch (error: any) {
      console.error("History error:", error);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Start interview
  const startInterview = async () => {
    try {
      setLoading(true);
      setError("");
      setEvaluation(null);
      setQuestion("");
      setAnswer("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/interview/start`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to start interview"
        );
      }

      setInterview(data.interview);

      await getNextQuestion(data.interview._id);
      await loadInterviewHistory();
    } catch (error: any) {
      console.error("Start interview error:", error);

      setError(
        error.message || "Failed to start interview"
      );
    } finally {
      setLoading(false);
    }
  };

  // Get next question
  const getNextQuestion = async (interviewId?: string) => {
    try {
      setQuestionLoading(true);
      setError("");
      setEvaluation(null);
      setAnswer("");

      const token = localStorage.getItem("token");
      const id = interviewId || interview?._id;

      if (!id || !token) {
        return;
      }

      const response = await fetch(
        `${API_URL}/api/interview/${id}/question`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to generate question"
        );
      }

      setQuestion(data.question || "");

      setInterview((prev: any) => ({
        ...prev,
        _id: id,
        difficulty: data.difficulty || prev?.difficulty,
        currentQuestionIndex:
          data.currentQuestionIndex ??
          prev?.currentQuestionIndex,
      }));
    } catch (error: any) {
      console.error("Question error:", error);

      setError(
        error.message || "Failed to generate question"
      );
    } finally {
      setQuestionLoading(false);
    }
  };

  // Submit answer
  const submitAnswer = async () => {
    if (!answer.trim()) {
      setError("Please enter your answer first.");
      return;
    }

    if (!interview?._id) {
      setError("Please start an interview first.");
      return;
    }

    try {
      setAnswerLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/interview/${interview._id}/answer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ answer }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to submit answer"
        );
      }

      setEvaluation({
        score: data.score,
        feedback: data.feedback,
        difficulty: data.difficulty,
        newDifficulty: data.newDifficulty,
        previousDifficulty: data.previousDifficulty,
        totalScore: data.totalScore,
        repeatedAnswer: data.repeatedAnswer,
        nextQuestion: data.nextQuestion,
        followUpQuestion: data.followUpQuestion,
      });

      setInterview((prev: any) => ({
        ...prev,
        difficulty:
          data.newDifficulty ||
          data.difficulty ||
          prev?.difficulty,
        totalScore: data.totalScore ?? prev?.totalScore,
        currentQuestionIndex:
          data.nextQuestionIndex ??
          prev?.currentQuestionIndex,
      }));

      if (data.followUpQuestion) {
        setQuestion(data.followUpQuestion);
        setAnswer("");
        return;
      }

      if (data.nextQuestion) {
        setQuestion(data.nextQuestion);
        setAnswer("");
        return;
      }

      setAnswer("");
      await getNextQuestion(interview._id);
    } catch (error: any) {
      console.error("Submit answer error:", error);

      setError(
        error.message || "Failed to submit answer"
      );
    } finally {
      setAnswerLoading(false);
      await loadInterviewHistory();
    }
  };

  // Skip question
  const skipQuestion = async () => {
    if (!interview?._id) {
      setError("Please start an interview first.");
      return;
    }

    try {
      setSkipLoading(true);
      setError("");
      setEvaluation(null);

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/interview/${interview._id}/skip`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to skip question"
        );
      }

      setAnswer("");

      setInterview((prev: any) => ({
        ...prev,
        questionsSkipped:
          data.questionsSkipped ?? prev?.questionsSkipped,
        currentQuestionIndex:
          data.nextQuestionIndex ??
          prev?.currentQuestionIndex,
      }));

      await getNextQuestion(interview._id);
    } catch (error: any) {
      console.error("Skip question error:", error);

      setError(error.message || "Failed to skip question");
    } finally {
      setSkipLoading(false);
      await loadInterviewHistory();
    }
  };

  // Complete interview
  const completeInterview = async () => {
    if (!interview?._id) {
      setError("Please start an interview first.");
      return;
    }

    try {
      setCompleteLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        router.push("/");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/interview/${interview._id}/complete`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to complete interview"
        );
      }

      await loadInterviewHistory();
      router.push(`/report?id=${interview._id}`);
    } catch (error: any) {
      console.error("Complete interview error:", error);

      setError(
        error.message || "Failed to complete interview"
      );
    } finally {
      setCompleteLoading(false);
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/");
  };

  // Difficulty styles
  const getDifficultyClass = (difficulty: string) => {
    if (difficulty === "easy") {
      return "bg-green-100 text-green-700";
    }

    if (difficulty === "medium") {
      return "bg-yellow-100 text-yellow-700";
    }

    return "bg-red-100 text-red-700";
  };

  // Status styles
  const getStatusClass = (status: string) => {
    if (status === "completed") {
      return "bg-green-100 text-green-700";
    }

    if (status === "in_progress") {
      return "bg-blue-100 text-blue-700";
    }

    return "bg-gray-100 text-gray-700";
  };

  // Format date
  const formatDate = (date: string) => {
    if (!date) {
      return "-";
    }

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <main className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="border-b bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              AI Mock Interview
            </h1>
            <p className="text-sm text-gray-500">
              Adaptive AI-powered interview platform
            </p>
          </div>

          <button
            onClick={logout}
            className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 transition hover:bg-gray-100"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">
            Welcome{user?.name ? `, ${user.name}` : ""} 👋
          </h2>
          <p className="mt-2 text-gray-600">
            Test your skills with an adaptive AI interview.
          </p>
        </div>

        {/* Career Development Tools */}
        <section className="mb-8">
          <h3 className="mb-4 text-xl font-bold text-gray-900">
            Career Development Tools
          </h3>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <button
              onClick={() => router.push("/placement-readiness")}
              className="rounded-2xl border bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-3 text-3xl">🎯</div>
              <h4 className="text-lg font-bold text-gray-900">
                Placement Readiness
              </h4>
              <p className="mt-2 text-sm text-gray-600">
                Review your readiness score, skill gaps, and personalized
                career roadmap.
              </p>
              <span className="mt-4 inline-block font-semibold text-blue-700">
                Open Feature →
              </span>
            </button>

            <button
              onClick={() => router.push("/peer-challenge")}
              className="rounded-2xl border bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-3 text-3xl">🏆</div>
              <h4 className="text-lg font-bold text-gray-900">
                Peer Challenge Arena
              </h4>
              <p className="mt-2 text-sm text-gray-600">
                Practice challenges, submit answers, and track your scores.
              </p>
              <span className="mt-4 inline-block font-semibold text-blue-700">
                Open Feature →
              </span>
            </button>

            <button
              onClick={() => router.push("/recruiter-simulator")}
              className="rounded-2xl border bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-3 text-3xl">💼</div>
              <h4 className="text-lg font-bold text-gray-900">
                Recruiter Simulator
              </h4>
              <p className="mt-2 text-sm text-gray-600">
                Practice job-specific interviews and review feedback.
              </p>
              <span className="mt-4 inline-block font-semibold text-blue-700">
                Open Feature →
              </span>
            </button>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
            {error}
          </div>
        )}

        {/* Start interview */}
        {!interview && (
          <div className="mb-10 rounded-2xl border bg-white p-8 shadow-sm">
            <div className="max-w-2xl">
              <h3 className="text-2xl font-bold text-gray-900">
                Practice Interview
              </h3>

              <p className="mt-2 text-gray-600">
                Start an AI-powered mock interview. The difficulty
                automatically changes according to your performance.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
                  Adaptive Difficulty
                </span>
                <span className="rounded-full bg-purple-50 px-4 py-2 text-sm font-medium text-purple-700">
                  AI Evaluation
                </span>
                <span className="rounded-full bg-green-50 px-4 py-2 text-sm font-medium text-green-700">
                  Performance Report
                </span>
              </div>

              <button
                onClick={startInterview}
                disabled={loading}
                className="mt-8 rounded-xl bg-black px-6 py-3 font-semibold text-white transition hover:bg-gray-800 disabled:opacity-50"
              >
                {loading ? "Starting..." : "Start New Interview"}
              </button>
            </div>
          </div>
        )}

        {/* Active interview */}
        {interview && (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <div className="rounded-2xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Current Difficulty</p>
                <span
                  className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-semibold ${getDifficultyClass(
                    interview.difficulty
                  )}`}
                >
                  {interview.difficulty || "easy"}
                </span>
              </div>

              <div className="rounded-2xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Total Score</p>
                <p className="mt-1 text-3xl font-bold text-gray-900">
                  {interview.totalScore || 0}
                </p>
              </div>

              <div className="rounded-2xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Questions</p>
                <p className="mt-1 text-3xl font-bold text-gray-900">
                  {interview.questionsAsked || 0}
                </p>
              </div>

              <div className="rounded-2xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Status</p>
                <span className="mt-2 inline-block rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                  {interview.status || "In Progress"}
                </span>
              </div>
            </div>

            {/* Question card */}
            <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
              <div className="flex items-center justify-between border-b p-6">
                <div>
                  <p className="text-sm text-gray-500">
                    Interview Question
                  </p>
                  <span
                    className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${getDifficultyClass(
                      interview.difficulty
                    )}`}
                  >
                    {interview.difficulty || "easy"}
                  </span>
                </div>

                <div className="text-sm text-gray-500">
                  Question {(interview.currentQuestionIndex ?? 0) + 1}
                </div>
              </div>

              <div className="p-6">
                {questionLoading ? (
                  <div className="py-12 text-center text-gray-500">
                    Generating your next question...
                  </div>
                ) : (
                  <>
                    <div className="rounded-xl border bg-gray-50 p-5">
                      <p className="text-lg font-semibold leading-relaxed text-gray-900">
                        {question || "No question available"}
                      </p>
                    </div>

                    <textarea
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      placeholder="Type your answer here..."
                      rows={7}
                      className="mt-5 w-full resize-none rounded-xl border border-gray-300 p-4 outline-none focus:ring-2 focus:ring-black"
                      disabled={answerLoading || skipLoading}
                    />

                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        onClick={submitAnswer}
                        disabled={
                          answerLoading ||
                          skipLoading ||
                          !answer.trim()
                        }
                        className="rounded-xl bg-black px-5 py-3 font-semibold text-white transition hover:bg-gray-800 disabled:opacity-50"
                      >
                        {answerLoading ? "Evaluating..." : "Submit Answer"}
                      </button>

                      <button
                        onClick={skipQuestion}
                        disabled={answerLoading || skipLoading}
                        className="rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                      >
                        {skipLoading ? "Skipping..." : "Skip Question"}
                      </button>

                      <button
                        onClick={completeInterview}
                        disabled={
                          completeLoading ||
                          answerLoading ||
                          skipLoading
                        }
                        className="rounded-xl border border-red-300 px-5 py-3 font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        {completeLoading
                          ? "Completing..."
                          : "Complete Interview"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* AI evaluation */}
            {evaluation && (
              <div className="rounded-2xl border bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-xl font-bold text-gray-900">
                    AI Evaluation
                  </h3>
                  <div className="text-3xl font-bold text-gray-900">
                    {evaluation.score}
                    <span className="text-lg text-gray-400">/10</span>
                  </div>
                </div>

                <div className="rounded-xl border bg-gray-50 p-5">
                  <p className="mb-2 text-sm font-semibold text-gray-500">
                    AI Feedback
                  </p>
                  <p className="leading-relaxed text-gray-800">
                    {evaluation.feedback}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">Score</p>
                    <p className="text-lg font-bold">
                      {evaluation.score}/10
                    </p>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">Difficulty</p>
                    <p className="text-lg font-bold">
                      {evaluation.newDifficulty ||
                        evaluation.difficulty ||
                        interview.difficulty}
                    </p>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-500">Total Score</p>
                    <p className="text-lg font-bold">
                      {evaluation.totalScore ??
                        interview.totalScore ??
                        0}
                    </p>
                  </div>
                </div>

                {evaluation.repeatedAnswer && (
                  <div className="mt-5 rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-yellow-800">
                    ⚠️ Your answer appears to be similar to an earlier answer.
                  </div>
                )}

                {(evaluation.followUpQuestion ||
                  evaluation.nextQuestion) && (
                  <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <p className="text-sm font-semibold text-blue-700">
                      Follow-up Question
                    </p>
                    <p className="mt-2 font-medium text-gray-800">
                      {evaluation.followUpQuestion ||
                        evaluation.nextQuestion}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Previous interviews */}
        <section className="mt-12">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Previous Interviews
              </h2>
              <p className="mt-1 text-gray-500">
                Review your previous interview performance.
              </p>
            </div>

            <button
              onClick={loadInterviewHistory}
              disabled={historyLoading}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-100 disabled:opacity-50"
            >
              {historyLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {historyLoading && (
            <div className="rounded-2xl border bg-white p-8 text-center text-gray-500">
              Loading previous interviews...
            </div>
          )}

          {!historyLoading && history.length === 0 && (
            <div className="rounded-2xl border bg-white p-8 text-center">
              <div className="mb-3 text-4xl">📋</div>
              <h3 className="text-lg font-semibold text-gray-900">
                No previous interviews available yet.
              </h3>
              <p className="mt-1 text-gray-500">
                Complete your first interview and it will appear here.
              </p>
            </div>
          )}

          {!historyLoading && history.length > 0 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {history.map((item) => (
                <div
                  key={item._id}
                  className="rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-gray-900">
                        {item.title || "AI Mock Interview"}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {formatDate(item.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClass(
                        item.status
                      )}`}
                    >
                      {item.status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="mt-5">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getDifficultyClass(
                        item.difficulty
                      )}`}
                    >
                      {item.difficulty}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-gray-50 p-3">
                      <p className="text-xs text-gray-500">Score</p>
                      <p className="text-lg font-bold">{item.totalScore}</p>
                    </div>

                    <div className="rounded-xl bg-gray-50 p-3">
                      <p className="text-xs text-gray-500">Questions</p>
                      <p className="text-lg font-bold">
                        {item.questionsAsked}
                      </p>
                    </div>

                    <div className="rounded-xl bg-gray-50 p-3">
                      <p className="text-xs text-gray-500">Skipped</p>
                      <p className="text-lg font-bold">
                        {item.questionsSkipped}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      router.push(`/report?id=${item._id}`)
                    }
                    className="mt-5 w-full rounded-xl bg-black px-4 py-3 font-semibold text-white transition hover:bg-gray-800"
                  >
                    View Report
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}