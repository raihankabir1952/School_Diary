"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import {
    XCircle,
    RefreshCw,
    ArrowLeft,
} from "lucide-react";

function PaymentCancelContent() {
    const searchParams = useSearchParams();
    const transactionId = searchParams.get("tran_id");

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8F7FF] px-4 py-10">
            <div className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-50">
                    <XCircle size={44} className="text-amber-600" />
                </div>

                <h1 className="mt-6 text-2xl font-bold text-gray-900">
                    Payment Cancelled
                </h1>

                <p className="mt-3 text-sm leading-6 text-gray-500">
                    Your payment was cancelled. No payment has been completed.
                    You can try again whenever you are ready.
                </p>

                {transactionId && (
                    <div className="mt-6 rounded-xl bg-gray-50 p-4 text-left">
                        <p className="text-xs font-medium text-gray-500">
                            Transaction ID
                        </p>

                        <p className="mt-1 break-all text-sm font-semibold text-gray-800">
                            {transactionId}
                        </p>
                    </div>
                )}

                <Link
                    href="/student-dashboard/payments"
                    className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800"
                >
                    <RefreshCw size={16} />
                    Try Again
                </Link>

                <Link
                    href="/"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#3730A3]"
                >
                    <ArrowLeft size={15} />
                    Back to Home
                </Link>
            </div>
        </div>
    );
}

export default function PaymentCancelPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center bg-[#F8F7FF]">
                    Loading...
                </div>
            }
        >
            <PaymentCancelContent />
        </Suspense>
    );
}