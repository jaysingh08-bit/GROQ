"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";

type QuestionProgress = {
  questionNumber: number;
  question: string;
  difficulty: string;
  score: number;
  skipped: boolean;
  repeatedAnswer: boolean;
};

type Report = {
  interviewId: string;
  totalScore: number;
  averageScore: number;
  performanceLevel: string;
  totalQuestions: number;
  questionsAnswered: number;
  questionsSkipped: number;
  repeatedAnswers: number;

  difficultyCount: {
    easy: number;
    medium: number;
    hard: number;
  };

  difficultyProgression: QuestionProgress[];

  completedAt: string;
};

export default function ReportPage() {
  const router = useRouter();

  const searchParams = useSearchParams();

  const interviewId =
    searchParams.get("id");

  const [report, setReport] =
    useState<Report | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // =====================================================
  // Load report
  // =====================================================

  useEffect(() => {
    if (!interviewId) {
      setError(
        "Interview ID is missing."
      );

      setLoading(false);

      return;
    }

    loadReport();
  }, [interviewId]);

  // =====================================================
  // Fetch interview
  // =====================================================

  const loadReport = async () => {
    try {
      setLoading(true);
      setError("");

      const token =
        localStorage.getItem("token");

      if (!token) {
        setError(
          "Please login first."
        );

        setLoading(false);

        return;
      }

      const response =
        await fetch(
          `http://localhost:5000/api/interview/${interviewId}`,
          {
            method: "GET",
            headers: {
              Authorization:
                `Bearer ${token}`,
            },
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to load interview"
        );
      }

      const interview =
        data.interview;

      const questions =
        interview.questions || [];

      // =================================================
      // Answered questions
      // =================================================

      const answeredQuestions =
        questions.filter(
          (question: any) =>
            question.answer &&
            question.answer.trim() !== "" &&
            !question.skipped
        );

      // =================================================
      // Skipped questions
      // =================================================

      const skippedQuestions =
        questions.filter(
          (question: any) =>
            question.skipped
        );

      // =================================================
      // Average score
      // =================================================

      const averageScore =
        answeredQuestions.length > 0
          ? Number(
              (
                answeredQuestions.reduce(
                  (
                    total: number,
                    question: any
                  ) =>
                    total +
                    Number(
                      question.score || 0
                    ),
                  0
                ) /
                answeredQuestions.length
              ).toFixed(2)
            )
          : 0;

      // =================================================
      // Performance level
      // =================================================

      let performanceLevel =
        "Needs Improvement";

      if (averageScore >= 8) {
        performanceLevel =
          "Excellent";
      } else if (averageScore >= 6) {
        performanceLevel =
          "Good";
      } else if (averageScore >= 4) {
        performanceLevel =
          "Average";
      }

      // =================================================
      // Difficulty count
      // =================================================

      const difficultyCount = {
        easy: questions.filter(
          (question: any) =>
            question.difficulty ===
            "easy"
        ).length,

        medium: questions.filter(
          (question: any) =>
            question.difficulty ===
            "medium"
        ).length,

        hard: questions.filter(
          (question: any) =>
            question.difficulty ===
            "hard"
        ).length,
      };

      // =================================================
      // Repeated answers
      // =================================================

      const repeatedAnswers =
        questions.filter(
          (question: any) =>
            question.repeatedAnswer
        ).length;

      // =================================================
      // Question progression
      // =================================================

      const difficultyProgression =
        questions.map(
          (
            question: any,
            index: number
          ) => ({
            questionNumber:
              index + 1,

            question:
              question.question,

            difficulty:
              question.difficulty,

            score:
              Number(
                question.score || 0
              ),

            skipped:
              Boolean(
                question.skipped
              ),

            repeatedAnswer:
              Boolean(
                question.repeatedAnswer
              ),
          })
        );

      // =================================================
      // Set report
      // =================================================

      setReport({
        interviewId:
          interview._id,

        totalScore:
          Number(
            interview.totalScore || 0
          ),

        averageScore,

        performanceLevel,

        totalQuestions:
          questions.length,

        questionsAnswered:
          answeredQuestions.length,

        questionsSkipped:
          skippedQuestions.length,

        repeatedAnswers,

        difficultyCount,

        difficultyProgression,

        completedAt:
          interview.updatedAt,
      });
    } catch (error: any) {
      console.error(
        "Report error:",
        error
      );

      setError(
        error.message ||
          "Failed to load report"
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // Loading screen
  // =====================================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">

        <div className="text-center">

          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-indigo-500"></div>

          <h1 className="mt-5 text-2xl font-bold">
            Loading Report...
          </h1>

          <p className="mt-2 text-slate-400">
            Preparing your interview results
          </p>

        </div>

      </main>
    );
  }

  // =====================================================
  // Error screen
  // =====================================================

  if (error || !report) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">

        <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center">

          <div className="text-5xl">
            ⚠️
          </div>

          <h1 className="mt-4 text-2xl font-bold text-red-400">
            Unable to Load Report
          </h1>

          <p className="mt-3 text-slate-400">
            {error ||
              "Report not available."}
          </p>

          <button
            onClick={() =>
              router.push(
                "/dashboard"
              )
            }
            className="mt-6 rounded-xl bg-indigo-600 px-6 py-3 font-semibold hover:bg-indigo-500"
          >
            Back to Dashboard
          </button>

        </div>

      </main>
    );
  }

  // =====================================================
  // Performance color
  // =====================================================

  const performanceColor =
    report.performanceLevel ===
    "Excellent"
      ? "text-green-400"
      : report.performanceLevel ===
        "Good"
      ? "text-blue-400"
      : report.performanceLevel ===
        "Average"
      ? "text-yellow-400"
      : "text-red-400";

  // =====================================================
  // Performance background
  // =====================================================

  const performanceBackground =
    report.performanceLevel ===
    "Excellent"
      ? "bg-green-500/10 border-green-500/20"
      : report.performanceLevel ===
        "Good"
      ? "bg-blue-500/10 border-blue-500/20"
      : report.performanceLevel ===
        "Average"
      ? "bg-yellow-500/10 border-yellow-500/20"
      : "bg-red-500/10 border-red-500/20";

  // =====================================================
  // Difficulty total
  // =====================================================

  const difficultyTotal =
    report.difficultyCount.easy +
    report.difficultyCount.medium +
    report.difficultyCount.hard;

  // =====================================================
  // Difficulty percentages
  // =====================================================

  const easyPercentage =
    difficultyTotal > 0
      ? Math.round(
          (report.difficultyCount.easy /
            difficultyTotal) *
            100
        )
      : 0;

  const mediumPercentage =
    difficultyTotal > 0
      ? Math.round(
          (report.difficultyCount.medium /
            difficultyTotal) *
            100
        )
      : 0;

  const hardPercentage =
    difficultyTotal > 0
      ? Math.round(
          (report.difficultyCount.hard /
            difficultyTotal) *
            100
        )
      : 0;

  // =====================================================
  // Get score color
  // =====================================================

  const getScoreColor =
    (score: number) => {
      if (score >= 8) {
        return "text-green-400";
      }

      if (score >= 6) {
        return "text-blue-400";
      }

      if (score >= 4) {
        return "text-yellow-400";
      }

      return "text-red-400";
    };

  // =====================================================
  // Get difficulty style
  // =====================================================

  const getDifficultyClass =
    (difficulty: string) => {
      if (
        difficulty === "easy"
      ) {
        return "border-green-500/30 bg-green-500/10 text-green-400";
      }

      if (
        difficulty === "medium"
      ) {
        return "border-yellow-500/30 bg-yellow-500/10 text-yellow-400";
      }

      return "border-red-500/30 bg-red-500/10 text-red-400";
    };

  // =====================================================
  // Performance summary
  // =====================================================

  const getPerformanceSummary =
    () => {
      if (
        report.performanceLevel ===
        "Excellent"
      ) {
        return "Excellent performance! Your answers demonstrate strong technical understanding and problem-solving ability.";
      }

      if (
        report.performanceLevel ===
        "Good"
      ) {
        return "Good performance! You demonstrated a solid understanding of the interview topics with room for further improvement.";
      }

      if (
        report.performanceLevel ===
        "Average"
      ) {
        return "Average performance. You have a foundation to build on, but more practice can improve your technical confidence.";
      }

      return "Your performance needs improvement. Focus on understanding core concepts and practice explaining your answers clearly.";
    };

  // =====================================================
  // Page
  // =====================================================

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-8 text-white sm:px-6 lg:px-8">

      <div className="mx-auto max-w-6xl">

        {/* =================================================
            Header
        ================================================= */}

        <header className="mb-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

          <div>

            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-400">
              AI Mock Interview
            </p>

            <h1 className="mt-2 text-4xl font-black sm:text-5xl">
              Interview Report
            </h1>

            <p className="mt-3 text-slate-400">
              Detailed analysis of your
              adaptive interview performance.
            </p>

          </div>

          <button
            onClick={() =>
              router.push(
                "/dashboard"
              )
            }
            className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 font-semibold text-slate-300 transition hover:bg-slate-800"
          >
            ← Back to Dashboard
          </button>

        </header>

        {/* =================================================
            Main Performance
        ================================================= */}

        <section
          className={`mb-8 rounded-3xl border p-8 text-center shadow-2xl ${performanceBackground}`}
        >

          <p className="text-sm font-semibold uppercase tracking-widest text-slate-500">
            Overall Performance
          </p>

          <div className="mt-5 text-7xl font-black sm:text-8xl">

            {report.averageScore}

            <span className="text-3xl text-slate-500">
              /10
            </span>

          </div>

          <h2
            className={`mt-4 text-3xl font-black ${performanceColor}`}
          >
            {report.performanceLevel}
          </h2>

          <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-400">
            {getPerformanceSummary()}
          </p>

        </section>

        {/* =================================================
            Statistics
        ================================================= */}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {/* Total Score */}

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">

            <div className="flex items-center justify-between">

              <p className="text-sm text-slate-500">
                Total Score
              </p>

              <span className="text-xl">
                🎯
              </span>

            </div>

            <p className="mt-3 text-3xl font-black">
              {report.totalScore}
            </p>

          </div>

          {/* Answered */}

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">

            <div className="flex items-center justify-between">

              <p className="text-sm text-slate-500">
                Answered
              </p>

              <span className="text-xl">
                ✓
              </span>

            </div>

            <p className="mt-3 text-3xl font-black">
              {report.questionsAnswered}
            </p>

          </div>

          {/* Skipped */}

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">

            <div className="flex items-center justify-between">

              <p className="text-sm text-slate-500">
                Skipped
              </p>

              <span className="text-xl">
                ⏭
              </span>

            </div>

            <p className="mt-3 text-3xl font-black">
              {report.questionsSkipped}
            </p>

          </div>

          {/* Repeated */}

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">

            <div className="flex items-center justify-between">

              <p className="text-sm text-slate-500">
                Repeated Answers
              </p>

              <span className="text-xl">
                ⚠️
              </span>

            </div>

            <p className="mt-3 text-3xl font-black">
              {report.repeatedAnswers}
            </p>

          </div>

        </section>

        {/* =================================================
            Difficulty Progression
        ================================================= */}

        <section className="mb-8 rounded-2xl border border-slate-800 bg-slate-900/80 p-7">

          <div>

            <h2 className="text-2xl font-bold">
              Difficulty Progression
            </h2>

            <p className="mt-2 text-slate-400">
              The AI adjusts question difficulty
              according to your performance.
            </p>

          </div>

          {/* Difficulty cards */}

          <div className="mt-6 grid gap-4 md:grid-cols-3">

            {/* Easy */}

            <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-5">

              <div className="flex items-center justify-between">

                <p className="font-semibold text-green-400">
                  Easy
                </p>

                <p className="text-2xl font-black">
                  {report.difficultyCount.easy}
                </p>

              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">

                <div
                  className="h-full rounded-full bg-green-500"
                  style={{
                    width: `${easyPercentage}%`,
                  }}
                />

              </div>

              <p className="mt-2 text-xs text-slate-500">
                {easyPercentage}% of questions
              </p>

            </div>

            {/* Medium */}

            <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-5">

              <div className="flex items-center justify-between">

                <p className="font-semibold text-yellow-400">
                  Medium
                </p>

                <p className="text-2xl font-black">
                  {report.difficultyCount.medium}
                </p>

              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">

                <div
                  className="h-full rounded-full bg-yellow-500"
                  style={{
                    width: `${mediumPercentage}%`,
                  }}
                />

              </div>

              <p className="mt-2 text-xs text-slate-500">
                {mediumPercentage}% of questions
              </p>

            </div>

            {/* Hard */}

            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">

              <div className="flex items-center justify-between">

                <p className="font-semibold text-red-400">
                  Hard
                </p>

                <p className="text-2xl font-black">
                  {report.difficultyCount.hard}
                </p>

              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">

                <div
                  className="h-full rounded-full bg-red-500"
                  style={{
                    width: `${hardPercentage}%`,
                  }}
                />

              </div>

              <p className="mt-2 text-xs text-slate-500">
                {hardPercentage}% of questions
              </p>

            </div>

          </div>

          {/* Difficulty path */}

          <div className="mt-8">

            <p className="mb-3 text-sm font-semibold text-slate-400">
              Difficulty Path
            </p>

            <div className="flex flex-wrap items-center gap-2">

              {report.difficultyProgression.map(
                (item, index) => (
                  <div
                    key={
                      item.questionNumber
                    }
                    className="flex items-center gap-2"
                  >

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${getDifficultyClass(
                        item.difficulty
                      )}`}
                    >
                      {item.difficulty}
                    </span>

                    {index <
                      report.difficultyProgression
                        .length -
                        1 && (
                      <span className="text-slate-600">
                        →
                      </span>
                    )}

                  </div>
                )
              )}

            </div>

          </div>

        </section>

        {/* =================================================
            Question Progression
        ================================================= */}

        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-7">

          <div>

            <h2 className="text-2xl font-bold">
              Question Progression
            </h2>

            <p className="mt-2 text-slate-400">
              Review your performance question
              by question.
            </p>

          </div>

          <div className="mt-6 space-y-5">

            {report.difficultyProgression.map(
              (item) => {

                const scorePercentage =
                  Math.max(
                    0,
                    Math.min(
                      item.score * 10,
                      100
                    )
                  );

                return (
                  <div
                    key={
                      item.questionNumber
                    }
                    className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6"
                  >

                    {/* Question header */}

                    <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">

                      <div className="flex-1">

                        <div className="flex flex-wrap items-center gap-2">

                          <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-400">
                            Question{" "}
                            {item.questionNumber}
                          </span>

                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${getDifficultyClass(
                              item.difficulty
                            )}`}
                          >
                            {item.difficulty}
                          </span>

                          {item.skipped && (
                            <span className="rounded-full border border-slate-600 bg-slate-700/30 px-3 py-1 text-xs font-bold text-slate-400">
                              Skipped
                            </span>
                          )}

                          {item.repeatedAnswer && (
                            <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-400">
                              Repeated Answer
                            </span>
                          )}

                        </div>

                        <p className="mt-4 leading-7 text-slate-300">
                          {item.question}
                        </p>

                      </div>

                      {/* Score */}

                      <div className="min-w-[90px] rounded-xl bg-slate-900 px-5 py-3 text-center">

                        <p className="text-xs text-slate-500">
                          Score
                        </p>

                        <p
                          className={`text-2xl font-black ${getScoreColor(
                            item.score
                          )}`}
                        >
                          {item.score}

                          <span className="text-sm text-slate-500">
                            /10
                          </span>

                        </p>

                      </div>

                    </div>

                    {/* Score progress */}

                    {!item.skipped && (
                      <div className="mt-6">

                        <div className="mb-2 flex justify-between text-xs text-slate-500">

                          <span>
                            Performance
                          </span>

                          <span>
                            {item.score}/10
                          </span>

                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-800">

                          <div
                            className="h-full rounded-full bg-indigo-500 transition-all"
                            style={{
                              width: `${scorePercentage}%`,
                            }}
                          />

                        </div>

                      </div>
                    )}

                  </div>
                );
              }
            )}

          </div>

        </section>

        {/* =================================================
            Final Summary
        ================================================= */}

        <section className="mt-8 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-7">

          <h2 className="text-2xl font-bold">
            Performance Summary
          </h2>

          <div className="mt-5 grid gap-5 md:grid-cols-2">

            <div>

              <p className="text-sm text-slate-500">
                What went well
              </p>

              <p className="mt-2 leading-7 text-slate-300">

                {report.averageScore >= 8
                  ? "You performed very strongly and handled difficult questions effectively."
                  : report.averageScore >= 6
                  ? "You demonstrated a good understanding of the interview topics."
                  : "You completed the interview and identified areas that can be improved."}

              </p>

            </div>

            <div>

              <p className="text-sm text-slate-500">
                Areas to improve
              </p>

              <p className="mt-2 leading-7 text-slate-300">

                {report.repeatedAnswers > 0
                  ? "Try to provide more varied and specific answers instead of repeating previous responses."
                  : report.questionsSkipped > 0
                  ? "Try to attempt more questions to demonstrate your knowledge and improve your overall score."
                  : report.averageScore < 8
                  ? "Continue practicing technical concepts and focus on explaining your reasoning clearly."
                  : "Keep practicing advanced problems to maintain and improve your performance."}

              </p>

            </div>

          </div>

        </section>

        {/* =================================================
            Interview Information
        ================================================= */}

        <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">

          <div className="grid gap-5 md:grid-cols-2">

            <div>

              <p className="text-xs uppercase tracking-wider text-slate-500">
                Interview ID
              </p>

              <p className="mt-2 break-all font-mono text-sm text-slate-400">
                {report.interviewId}
              </p>

            </div>

            <div>

              <p className="text-xs uppercase tracking-wider text-slate-500">
                Completed
              </p>

              <p className="mt-2 text-sm text-slate-400">
                {new Date(
                  report.completedAt
                ).toLocaleString(
                  "en-IN"
                )}
              </p>

            </div>

          </div>

        </section>

        {/* =================================================
            Bottom button
        ================================================= */}

        <div className="mt-8 flex justify-center">

          <button
            onClick={() =>
              router.push(
                "/dashboard"
              )
            }
            className="rounded-xl bg-indigo-600 px-8 py-3 font-bold transition hover:bg-indigo-500"
          >
            Start Another Interview
          </button>

        </div>

      </div>

    </main>
  );
}