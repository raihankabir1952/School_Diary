import { Suspense } from "react";
import ResultReviewClient from "./ResultReviewClient";

// This dynamic segment uses runtime data (URL param + authenticated fetch),
// so it opts out of instant-navigation prerender validation and streams the
// client component behind a Suspense boundary.
export const instant = false;

export default function ResultReviewPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-500">
                    Loading results...
                </div>
            }
        >
            <ResultReviewClient />
        </Suspense>
    );
}
