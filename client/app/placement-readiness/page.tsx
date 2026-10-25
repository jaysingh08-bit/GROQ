"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000";
type ReadinessReport = {
_id?: string;
overallScore?: number;
resumeScore?: number;
interviewScore?: number;
skillsScore?: number;
candidateType?: string;
strengths?: string[];
weaknesses?: string[];
recommendations?: string[];
roadmap?: string[];
message?: string;
};

export default function PlacementReadinessPage() {
const router = useRouter();

const [report, setReport] = useState<ReadinessReport | null>(null);
const [candidateType, setCandidateType] = useState("Fresher");
const [loading, setLoading] = useState(false);
const [fetching, setFetching] = useState(true);
const [error, setError] = useState("");
const [notice, setNotice] = useState("");

const api = `${API_URL}/api/placement-readiness`;

useEffect(() => {
const token = localStorage.getItem("token");


if (!token) {
  router.push("/");
  return;
}

void loadReport();

}, [router]);

async function loadReport() {
setFetching(true);
setError("");

try {
  const token = localStorage.getItem("token");

  if (!token) {
    router.push("/");
    return;
  }

  const response = await fetch(api, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (response.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/");
    return;
  }

  if (!response.ok) {
    throw new Error(data.message || "Could not load your report.");
  }

  setReport(data.report ?? data.readiness ?? data);
} catch (err) {
  setError(
    err instanceof Error ? err.message : "Could not load your report."
  );
} finally {
  setFetching(false);
}


}

async function generateReport() {
setLoading(true);
setError("");
setNotice("");


try {
  const token = localStorage.getItem("token");

  if (!token) {
    router.push("/");
    return;
  }

  const response = await fetch(`${api}/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ candidateType }),
  });

  const data = await response.json();

  if (response.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/");
    return;
  }

  if (!response.ok) {
    throw new Error(data.message || "Could not generate your report.");
  }

  setReport(data.report ?? data.readiness ?? data);
  setNotice("Your placement readiness report was generated.");
} catch (err) {
  setError(
    err instanceof Error ? err.message : "Could not generate your report."
  );
} finally {
  setLoading(false);
}


}

function score(value?: number) {
return typeof value === "number" ? value : 0;
}

function scoreCard(label: string, value?: number) {
const amount = score(value);


return (
  <div className="rounded-xl border bg-white p-5 shadow-sm">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="mt-2 text-3xl font-bold text-gray-900">{amount}/100</p>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
      <div
        className="h-full rounded-full bg-blue-600"
        style={{ width: `${Math.min(100, Math.max(0, amount))}%` }}
      />
    </div>
  </div>
);


}

function renderList(title: string, items?: string[]) {
return ( <section className="rounded-xl border bg-white p-5 shadow-sm"> <h3 className="text-lg font-bold text-gray-900">{title}</h3>

    {items?.length ? (
      <ul className="mt-3 list-inside list-disc space-y-2 text-gray-700">
        {items.map((item, index) => (
          <li key={`${title}-${index}`}>{item}</li>
        ))}
      </ul>
    ) : (
      <p className="mt-3 text-sm text-gray-500">
        No items available in this report yet.
      </p>
    )}
  </section>
);


}

return ( <main className="min-h-screen bg-gray-100 px-4 py-6 sm:px-6 lg:px-8"> <div className="mx-auto max-w-6xl"> <header className="mb-8 flex flex-wrap items-center justify-between gap-4"> <div> <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
Placement Readiness </h1> <p className="mt-2 text-gray-600">
Understand your strengths and prepare for your next opportunity. </p> </div>


      <button
        onClick={() => router.push("/dashboard")}
        className="rounded-lg border bg-white px-4 py-2 font-medium text-gray-700 hover:bg-gray-50"
      >
        Back to Dashboard
      </button>
    </header>

    <section className="mb-6 rounded-2xl border bg-white p-5 shadow-sm sm:p-7">
      <h2 className="text-xl font-bold text-gray-900">
        Generate your readiness report
      </h2>

      <p className="mt-2 text-sm text-gray-600">
        Your report uses the resume, interview, and skill assessment data
        available to your account.
      </p>

      <div className="mt-5 max-w-sm">
        <label
          htmlFor="candidateType"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Your current career stage
        </label>

        <select
          id="candidateType"
          value={candidateType}
          onChange={(event) => setCandidateType(event.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-gray-900"
        >
          <option value="Fresher">Fresher</option>
          <option value="Internship Seeker">Internship Seeker</option>
          <option value="Experienced">Experienced</option>
        </select>
      </div>

      <button
        onClick={generateReport}
        disabled={loading}
        className="mt-5 rounded-lg bg-black px-5 py-3 font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Generating report..." : "Generate Readiness Report"}
      </button>
    </section>

    {error && (
      <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
        {error}
      </div>
    )}

    {notice && (
      <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
        {notice}
      </div>
    )}

    {fetching ? (
      <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
        Loading your latest report...
      </div>
    ) : report ? (
      <div className="space-y-6">
        <section>
          <h2 className="mb-4 text-xl font-bold text-gray-900">
            Your scores
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {scoreCard("Overall readiness", report.overallScore)}
            {scoreCard("Resume", report.resumeScore)}
            {scoreCard("Interview", report.interviewScore)}
            {scoreCard("Skills", report.skillsScore)}
          </div>
        </section>

        {report.candidateType && (
          <p className="text-sm text-gray-600">
            Career stage: <strong>{report.candidateType}</strong>
          </p>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {renderList("Your strengths", report.strengths)}
          {renderList("Areas to improve", report.weaknesses)}
          {renderList("Recommendations", report.recommendations)}
          {renderList("Learning roadmap", report.roadmap)}
        </div>

        <button
          onClick={() => void loadReport()}
          disabled={fetching}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Refresh Report
        </button>
      </div>
    ) : (
      <section className="rounded-2xl border bg-white p-8 text-center">
        <h2 className="text-xl font-bold text-gray-900">
          No readiness report loaded
        </h2>
        <p className="mt-2 text-gray-600">
          Generate a report above to see your available placement scores and
          recommendations.
        </p>
      </section>
    )}
  </div>
</main>


);
}