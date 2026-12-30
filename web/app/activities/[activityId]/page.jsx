
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    Clock,
    MapPin,
    Ticket,
    Loader2,
    UserRound,
} from "lucide-react";

const API_URL =
    typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";;

const categoryLabels = {
    SPORTS: "Sports",
    CULTURAL: "Cultural",
    ACADEMIC: "Academic",
    OTHERS: "Others",
};

const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

export default function ActivityDetailsPage() {
    const params = useParams();
    const activityId = params.activityId;
    const reduceMotion = useReducedMotion();

    const [activity, setActivity] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!activityId) return;

        let cancelled = false;

        const fetchActivity = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    `${API_URL}/api/activities/published/${activityId}`,
                    { credentials: "include" }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to load activity details."
                    );
                }

                if (cancelled) return;

                setActivity(result.data);
            } catch (err) {
                if (cancelled) return;
                setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchActivity();

        return () => {
            cancelled = true;
        };
    }, [activityId]);

    return (
        <section className="min-h-screen bg-[#F8F7FF] px-4 pb-20 pt-28 sm:px-6 lg:px-8 lg:pt-36">
            <div className="mx-auto w-full max-w-5xl">

                {/* Back Button */}
                <Link
                    href="/activities"
                    className="mb-6 inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50"
                >
                    <ArrowLeft size={17} />
                    Back to Activities
                </Link>

                {/* Loading */}
                {loading ? (
                    <div className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-100 bg-white shadow-sm">
                        <Loader2 className="h-9 w-9 animate-spin text-[#3730A3]" />
                        <p className="text-sm text-gray-500">
                            Loading activity details...
                        </p>
                    </div>
                ) : error ? (
                    <div className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
                        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                            <AlertCircle size={24} />
                        </span>

                        <h2 className="mt-4 text-lg font-bold text-gray-800">
                            Activity Not Available
                        </h2>

                        <p className="mt-2 text-sm text-gray-500">
                            {error}
                        </p>

                        <Link
                            href="/activities"
                            className="mt-5 rounded-xl bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
                        >
                            Browse Activities
                        </Link>
                    </div>
                ) : activity ? (
                    <motion.article
                        initial={{
                            opacity: 0,
                            y: reduceMotion ? 0 : 25,
                        }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: reduceMotion ? 0 : 0.5,
                        }}
                        className="overflow-hidden rounded-2xl border border-indigo-100/70 bg-white shadow-sm"
                    >
                        {/* Activity Image */}
                        <div className="relative h-60 overflow-hidden bg-gradient-to-br from-[#3730A3] to-[#6366F1] sm:h-80 lg:h-[420px]">
                            {activity.image ? (
                                <Image
                                    src={activity.image}
                                    alt={activity.title || "Activity image"}
                                    fill
                                    unoptimized
                                    className="object-cover"
                                    sizes="(max-width: 1024px) 100vw, 1024px"
                                    priority
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center">
                                    <CalendarDays
                                        size={80}
                                        className="text-white/70"
                                    />
                                </div>
                            )}

                            <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#3730A3] shadow-sm">
                                <Ticket size={15} />
                                {categoryLabels[activity.category] ||
                                    activity.category}
                            </span>
                        </div>

                        {/* Activity Content */}
                        <div className="p-5 sm:p-8 lg:p-10">

                            {/* Title */}
                            <div className="max-w-3xl">
                                <h1 className="text-2xl font-bold leading-tight tracking-tight text-[#1F2937] sm:text-3xl lg:text-4xl">
                                    {activity.title}
                                </h1>

                                <p className="mt-4 whitespace-pre-line break-words text-sm leading-7 text-gray-600 sm:text-base">
                                    {activity.description}
                                </p>
                            </div>

                            {/* Event Information */}
                            <div className="mt-8">
                                <h2 className="text-lg font-bold text-[#1F2937]">
                                    Activity Information
                                </h2>

                                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">

                                    {/* Date */}
                                    <div className="flex items-start gap-4 rounded-xl border border-indigo-100 bg-[#F8F7FF] p-4">
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#3730A3] shadow-sm">
                                            <CalendarDays size={21} />
                                        </span>

                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Activity Date
                                            </p>
                                            <p className="mt-1 break-words text-sm font-semibold text-gray-800">
                                                {formatDate(activity.activityDate)}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Time */}
                                    <div className="flex items-start gap-4 rounded-xl border border-indigo-100 bg-[#F8F7FF] p-4">
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#3730A3] shadow-sm">
                                            <Clock size={21} />
                                        </span>

                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Activity Time
                                            </p>
                                            <p className="mt-1 break-words text-sm font-semibold text-gray-800">
                                                {activity.startTime} - {activity.endTime}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Venue */}
                                    <div className="flex items-start gap-4 rounded-xl border border-indigo-100 bg-[#F8F7FF] p-4">
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#3730A3] shadow-sm">
                                            <MapPin size={21} />
                                        </span>

                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Venue
                                            </p>
                                            <p className="mt-1 break-words text-sm font-semibold text-gray-800">
                                                {activity.venue}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Coordinator */}
                                    {activity.coordinatorName && (
                                        <div className="flex items-start gap-4 rounded-xl border border-indigo-100 bg-[#F8F7FF] p-4">
                                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#3730A3] shadow-sm">
                                                <UserRound size={21} />
                                            </span>

                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                    Organized By
                                                </p>
                                                <p className="mt-1 break-words text-sm font-semibold text-gray-800">
                                                    {activity.coordinatorName}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="mt-8 flex flex-col gap-3 border-t border-indigo-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-sm text-gray-500">
                                    Stay connected with our school activities.
                                </p>

                                <Link
                                    href="/activities"
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                                >
                                    <ArrowLeft size={16} />
                                    All Activities
                                </Link>
                            </div>
                        </div>
                    </motion.article>
                ) : null}
            </div>
        </section>
    );
}
