"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

// Read the server-generated filename from Content-Disposition.
const filenameFromDisposition = (header) => {
    if (!header) return null;

    const utf8 = header.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8) {
        try {
            return decodeURIComponent(utf8[1]);
        } catch {
            return utf8[1];
        }
    }

    const plain = header.match(/filename="?([^";]+)"?/i);
    return plain ? plain[1] : null;
};

/**
 * "Download Marksheet" button used by the Student, Parent and Admin result
 * pages. Fetches the PUBLISHED marksheet PDF from the API (authorization is
 * re-checked server-side on every request) and saves it with the
 * server-provided filename.
 *
 * `studentId` is only sent for PARENT and ADMIN usage — a STUDENT session
 * always downloads their own marksheet regardless of what is passed.
 */
export default function DownloadMarksheetButton({
    examId,
    studentId,
    label = "Download Marksheet",
    disabled = false,
    className = "inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60",
}) {
    const [downloading, setDownloading] = useState(false);

    const handleDownload = async () => {
        if (downloading || disabled || !examId) return;

        try {
            setDownloading(true);

            const params = studentId
                ? `?studentId=${encodeURIComponent(studentId)}`
                : "";

            const response = await fetch(
                `${API_URL}/api/exams/${encodeURIComponent(examId)}/marksheet${params}`,
                { credentials: "include" }
            );

            if (!response.ok) {
                let message = "Failed to download marksheet.";

                try {
                    const payload = await response.json();
                    message = payload.message || message;
                } catch {
                    // Non-JSON error body — keep the fallback message.
                }

                throw new Error(message);
            }

            const blob = await response.blob();
            const filename =
                filenameFromDisposition(
                    response.headers.get("Content-Disposition")
                ) || "Marksheet.pdf";

            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = filename;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            toast.error(err.message || "Failed to download marksheet.");
        } finally {
            setDownloading(false);
        }
    };

    return (
        <button
            type="button"
            onClick={handleDownload}
            disabled={downloading || disabled}
            className={className}
        >
            {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
                <Download className="h-4 w-4" />
            )}
            {downloading ? "Preparing PDF..." : label}
        </button>
    );
}
