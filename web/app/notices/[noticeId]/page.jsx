import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import NoticeDetailsClient from "./NoticeDetailsClient";

// This dynamic segment loads a notice by URL param from the API, so it opts
// out of instant-navigation validation and streams the client component
// behind a Suspense boundary.
export const instant = false;

export default function NoticeDetailsPage() {
    return (
        <Suspense
            fallback={
                <section className="min-h-screen bg-[#F8F7FF] px-4 pb-20 pt-28 sm:px-6 lg:px-8 lg:pt-36">
                    <div className="mx-auto flex min-h-64 w-full max-w-5xl flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-100/70 bg-white p-6 shadow-sm">
                        <Loader2
                            className="h-8 w-8 animate-spin text-[#3730A3]"
                            aria-label="Loading notice"
                        />
                        <p className="text-sm text-gray-500">
                            Loading notice...
                        </p>
                    </div>
                </section>
            }
        >
            <NoticeDetailsClient />
        </Suspense>
    );
}
