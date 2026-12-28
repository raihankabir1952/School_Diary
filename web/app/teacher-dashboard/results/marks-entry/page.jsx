import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import MarksEntryClient from "./MarksEntryClient";

// useSearchParams needs a Suspense boundary for prerendering.
export default function MarksEntryPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
                    <p className="text-sm text-gray-500">
                        Loading marks entry...
                    </p>
                </div>
            }
        >
            <MarksEntryClient />
        </Suspense>
    );
}
