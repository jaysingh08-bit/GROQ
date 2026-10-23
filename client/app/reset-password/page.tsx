import { Suspense } from "react";
import ResetPasswordContent from "./ResetPasswordContent";

export default function ResetPasswordPage() {
return (
<Suspense
fallback={ <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-8"> <div className="text-center"> <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" /> <p className="mt-4 text-gray-600">
Loading password reset page... </p> </div> </main>
}
> <ResetPasswordContent /> </Suspense>
);
}