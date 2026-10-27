"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
const API =
  (process.env.NEXT_PUBLIC_API_URL ||
    "https://groq-backend-8wmu.onrender.com") +
  "/api/peer-challenge";

type Challenge = {
  _id: string;
  title?: string;
  description?: string;
  question?: string;
  category?: string;
  difficulty?: string;
  frequency?: string;
  score?: number;
  completedBy?: string[];
  isActive?: boolean;
};

type Stats = {
  challengesCompleted?: number;
  totalScore?: number;
  averageScore?: number;
  currentStreak?: number;
  longestStreak?: number;
};

export default function PeerChallengePage() {
  const router = useRouter();

  const [daily, setDaily] = useState<Challenge[]>([]);
  const [weekly, setWeekly] = useState<Challenge[]>([]);
  const [stats, setStats] = useState<Stats>({});
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const request = useCallback(async (path: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/login");
      throw new Error("Please log in to continue.");
    }

    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  }, [router]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        request("/daily"),
        request("/weekly"),
        request("/stats"),
        request("/leaderboard"),
      ]);

      const [dailyResult, weeklyResult, statsResult, boardResult] = results;

      if (dailyResult.status === "fulfilled") {
        const data = dailyResult.value;
        const items = data.challenges ?? data.dailyChallenges ?? data;
        setDaily(Array.isArray(items) ? items : []);
      } else {
        setError(dailyResult.reason?.message || "Could not load daily challenges.");
      }

      if (weeklyResult.status === "fulfilled") {
        const data = weeklyResult.value;
        const items = data.challenges ?? data.weeklyChallenges ?? data;
        setWeekly(Array.isArray(items) ? items : []);
      }

      if (statsResult.status === "fulfilled") {
        setStats(statsResult.value.stats ?? {});
      }

      if (boardResult.status === "fulfilled") {
        const data = boardResult.value;
        const items = data.leaderboard ?? data.rankings ?? data.users ?? data;
        setLeaderboard(Array.isArray(items) ? items : []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function submitAnswer(id: string) {
    const answer = answers[id]?.trim();

    if (!answer) {
      setError("Please enter your answer first.");
      return;
    }

    setBusyId(id);
    setError("");
    setMessage("");

    try {
      const data = await request(`/${id}/evaluate`, {
        method: "POST",
        body: JSON.stringify({ answer }),
      });

      setMessage(data.message || "Answer submitted successfully.");
      setAnswers((previous) => ({ ...previous, [id]: "" }));
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit answer.");
    } finally {
      setBusyId("");
    }
  }

  function renderChallenges(items: Challenge[], emptyMessage: string) {
    if (items.length === 0) {
      return <p className="text-gray-500">{emptyMessage}</p>;
    }

    return (
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((challenge) => (
          <article
            key={challenge._id}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="mb-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-800">
                {challenge.category || "General"}
              </span>
              <span className="rounded-full bg-purple-100 px-3 py-1 text-sm text-purple-800">
                {challenge.difficulty || "Mixed"}
              </span>
            </div>

            <h3 className="text-lg font-semibold text-gray-900">
              {challenge.title || "Peer Challenge"}
            </h3>

            {challenge.description && (
              <p className="mt-2 text-sm text-gray-600">
                {challenge.description}
              </p>
            )}

            {challenge.question && (
              <p className="mt-3 whitespace-pre-wrap text-gray-800">
                {challenge.question}
              </p>
            )}

            <textarea
              value={answers[challenge._id] || ""}
              onChange={(event) =>
                setAnswers((previous) => ({
                  ...previous,
                  [challenge._id]: event.target.value,
                }))
              }
              placeholder="Write your answer here..."
              rows={4}
              className="mt-4 w-full rounded-lg border border-gray-300 p-3 text-gray-900 outline-none focus:border-blue-500"
            />

            <button
              type="button"
              disabled={busyId === challenge._id}
              onClick={() => void submitAnswer(challenge._id)}
              className="mt-3 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busyId === challenge._id ? "Submitting..." : "Submit Answer"}
            </button>
          </article>
        ))}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-900 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="mb-5 text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Dashboard
        </button>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Peer Challenge Arena</h1>
            <p className="mt-2 text-gray-600">
              Practice daily, improve your skills, and track your progress.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 hover:bg-gray-100"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-lg bg-red-100 p-3 text-red-800">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-5 rounded-lg bg-green-100 p-3 text-green-800">
            {message}
          </div>
        )}

        <section className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            ["Completed", stats.challengesCompleted ?? 0],
            ["Total Score", stats.totalScore ?? 0],
            ["Average Score", stats.averageScore ?? 0],
            ["Current Streak", stats.currentStreak ?? 0],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">{label}</p>
              <p className="mt-2 text-2xl font-bold">{value}</p>
            </div>
          ))}
        </section>

        {loading ? (
          <p className="mt-8 text-gray-600">Loading challenges...</p>
        ) : (
          <>
            <section className="mt-10">
              <h2 className="mb-4 text-2xl font-bold">Daily Challenges</h2>
              {renderChallenges(daily, "No daily challenges available.")}
            </section>

            <section className="mt-10">
              <h2 className="mb-4 text-2xl font-bold">Weekly Challenges</h2>
              {renderChallenges(weekly, "No weekly challenges available.")}
            </section>

            <section className="mt-10">
              <h2 className="mb-4 text-2xl font-bold">Leaderboard</h2>

              {leaderboard.length === 0 ? (
                <p className="text-gray-500">No leaderboard results available.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
                  <table className="w-full text-left">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="p-4">Rank</th>
                        <th className="p-4">Player</th>
                        <th className="p-4">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((player, index) => (
                        <tr
                          key={player._id || player.user?._id || index}
                          className="border-t border-gray-100"
                        >
                          <td className="p-4">{player.rank ?? index + 1}</td>
                          <td className="p-4">
                            {player.name ||
                              player.username ||
                              player.user?.name ||
                              "Player"}
                          </td>
                          <td className="p-4">
                            {player.totalScore ??
                              player.score ??
                              player.points ??
                              0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}