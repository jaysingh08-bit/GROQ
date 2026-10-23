import { Suspense } from "react";
import ReportContent from "./ReportContent";

export default function ReportPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-indigo-500" />

            <h1 className="mt-5 text-2xl font-bold">
              Loading Report...
            </h1>

            <p className="mt-2 text-slate-400">
              Preparing your interview results
            </p>
          </div>
        </main>
      }
    >
      <ReportContent />
    </Suspense>
  );
}