import { Suspense } from "react";
import MarksEntryClient from "./MarksEntryClient";

// useSearchParams needs a Suspense boundary for prerendering.
export default function MarksEntryPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-500">
                    Loading marks entry...
                </div>
            }
        >
            <MarksEntryClient />
        </Suspense>
    );
}
