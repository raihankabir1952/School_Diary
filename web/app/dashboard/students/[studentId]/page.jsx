import { Suspense } from "react";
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
                <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-500">
                    Loading student details...
                </div>
            }
        >
            <StudentDetailsClient />
        </Suspense>
    );
}
