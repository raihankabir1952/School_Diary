import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import StudentDetailsClient from "./StudentDetailsClient";

// This dynamic segment uses runtime data (URL param + authenticated
// fetch), so it opts out of instant-navigation prerender validation
// and streams the client component behind a Suspense boundary.
// See node_modules/next/dist/docs/app/api-reference/file-conventions/
// route-segment-config/instant.md (client-component pages pattern).
export const instant = false;

export default function StudentDetailsPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[50vh] flex-col items-center justify-center gap-2.5 rounded-2xl border border-indigo-100/70 bg-white p-6 text-sm text-gray-500 shadow-sm">
                    <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                    Loading student details...
                </div>
            }
        >
            <StudentDetailsClient />
        </Suspense>
    );
}
