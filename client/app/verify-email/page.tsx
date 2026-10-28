"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState("Verifying your email...");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      setStatus(
        "Verification token is missing. Please open the link from your email."
      );
      setLoading(false);
      return;
    }

    const verifyEmail = async () => {
      try {
        const backendUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!backendUrl) {
          throw new Error("Backend URL is not configured.");
        }

        const response = await fetch(
          `${backendUrl.replace(/\/$/, "")}/api/auth/verify-email?token=${encodeURIComponent(token)}`,
          { method: "GET" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Email verification failed."
          );
        }

        setSuccess(true);
        setStatus(
          data.message || "Your email has been verified successfully."
        );
      } catch (error: unknown) {
        setStatus(
          error instanceof Error
            ? error.message
            : "Unable to verify your email. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    verifyEmail();
  }, [searchParams]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        <div className="mb-4 text-5xl">
          {loading ? "⏳" : success ? "✅" : "⚠️"}
        </div>

        <h1 className="mb-4 text-2xl font-bold text-gray-900">
          {loading
            ? "Email Verification"
            : success
              ? "Email Verified!"
              : "Verification Failed"}
        </h1>

        <p className="text-gray-600">{status}</p>

        {!loading && success && (
          <a
            href="/login"
            className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Go to Login
          </a>
        )}

        {!loading && !success && (
          <a
            href="/"
            className="mt-6 inline-block rounded-lg bg-gray-800 px-6 py-3 font-semibold text-white hover:bg-gray-700"
          >
            Go to Home
          </a>
        )}
      </section>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          Loading verification page...
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}