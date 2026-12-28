
"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
    AlertCircle,
    CalendarDays,
    Clock,
    Loader2,
    MapPin,
    Ticket,
} from "lucide-react";
import Image from "next/image";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const categoryLabels = {
    SPORTS: "Sports",
    CULTURAL: "Cultural",
    ACADEMIC: "Academic",
    OTHERS: "Others",
};

const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

// Upcoming activities first (nearest first), then past activities (most recent first)
// activityDate is an ISO "YYYY-MM-DD" string, which compares correctly as a string
const sortByNearestUpcoming = (list) => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const upcoming = [];
    const past = [];

    list.forEach((activity) => {
        const activityDate = String(activity.activityDate || "");

        if (activityDate >= today) {
            upcoming.push(activity);
        } else {
            past.push(activity);
        }
    });

    upcoming.sort((a, b) =>
        String(a.activityDate).localeCompare(String(b.activityDate))
    );
    past.sort((a, b) =>
        String(b.activityDate).localeCompare(String(a.activityDate))
    );

    return [...upcoming, ...past];
};

export default function ActivitiesPage() {
    const reduceMotion = useReducedMotion();

    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const fetchActivities = async () => {
            try {
                setLoading(true);
                setError(null);

                const response = await fetch(
                    `${API_URL}/api/activities/published`,
                    { credentials: "include" }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to load activities."
                    );
                }

                if (cancelled) return;

                const published = (result.data || []).filter(
                    (activity) => activity.status === "PUBLISHED"
                );

                setActivities(sortByNearestUpcoming(published));
            } catch (err) {
                if (cancelled) return;

                setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchActivities();

        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    return (
        <section className="min-h-screen bg-[#F8F7FF] px-4 pb-20 pt-28 sm:px-6 lg:px-8 lg:pt-36">
            <div className="mx-auto w-full max-w-6xl space-y-6">

                {/* Page Header */}
                <header className="space-y-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#3730A3] shadow-sm">
                        <Ticket className="h-3.5 w-3.5" />
                        School Life
                    </span>

                    <div className="max-w-2xl">
                        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                            Activities
                            <span className="text-[#3730A3]"> Board</span>
                        </h1>

                        <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                            Discover upcoming events, programs and exciting
                            opportunities happening in our school community.
                        </p>
                    </div>
                </header>

                {/* Activity List */}
                {loading ? (
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-100/70 bg-white p-6 shadow-sm">
                        <Loader2
                            className="h-8 w-8 animate-spin text-[#3730A3]"
                            aria-label="Loading activities"
                        />
                        <p className="text-sm text-gray-500">
                            Loading activities...
                        </p>
                    </div>
                ) : error ? (
                    <div className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-600">
                            <AlertCircle className="h-5 w-5" />
                        </span>

                        <h2 className="mt-3 font-semibold text-red-700">
                            Failed to load activities
                        </h2>

                        <p className="mt-1 break-words text-sm text-red-600">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={() => setReloadKey((key) => key + 1)}
                            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                        >
                            Try Again
                        </button>
                    </div>
                ) : activities.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                            <Ticket className="h-7 w-7" />
                        </div>

                        <h2 className="mt-4 text-lg font-semibold text-[#1F2937]">
                            No Activities Yet
                        </h2>

                        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
                            There are no published activities right now. Check
                            back soon for upcoming events!
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {activities.map((activity, index) => (
                            <motion.article
                                key={activity._id}
                                initial={{
                                    opacity: 0,
                                    y: reduceMotion ? 0 : 35,
                                }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{
                                    duration: reduceMotion ? 0 : 0.6,
                                    delay: reduceMotion ? 0 : (index % 6) * 0.1,
                                }}
                                whileHover={
                                    reduceMotion
                                        ? {}
                                        : {
                                              y: -7,
                                              transition: { duration: 0.25 },
                                          }
                                }
                                className="group flex flex-col overflow-hidden rounded-2xl border border-indigo-100/70 bg-white shadow-sm transition-shadow duration-300 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/60"
                            >
                                {/* Image */}
                                <div className="relative h-48 overflow-hidden sm:h-52">
                                    {activity.image ? (
                                        <Image
                                            src={activity.image}
                                            alt={activity.title}
                                            width={900}
                                            height={208}
                                            unoptimized
                                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#3730A3] to-[#6366F1]">
                                            <CalendarDays
                                                size={54}
                                                className="text-white/70"
                                            />
                                        </div>
                                    )}

                                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#3730A3] shadow-sm backdrop-blur-sm">
                                        {categoryLabels[activity.category] ||
                                            activity.category}
                                    </span>
                                </div>

                                {/* Content */}
                                <div className="flex flex-1 flex-col p-5 sm:p-6">
                                    <h2 className="break-words text-lg font-bold leading-snug text-[#1F2937] transition-colors group-hover:text-[#3730A3]">
                                        {activity.title}
                                    </h2>

                                    <p className="mt-2.5 line-clamp-3 break-words text-sm leading-6 text-gray-500">
                                        {activity.description}
                                    </p>

                                    <div className="mt-5 space-y-2.5 rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                                        <div className="flex items-start gap-3 text-sm text-gray-600">
                                            <CalendarDays
                                                size={17}
                                                className="mt-0.5 shrink-0 text-[#3730A3]"
                                            />
                                            <span className="min-w-0 break-words">
                                                {formatDate(activity.activityDate)}
                                            </span>
                                        </div>

                                        <div className="flex items-start gap-3 text-sm text-gray-600">
                                            <Clock
                                                size={17}
                                                className="mt-0.5 shrink-0 text-[#3730A3]"
                                            />
                                            <span className="min-w-0 break-words">
                                                {activity.startTime} -{" "}
                                                {activity.endTime}
                                            </span>
                                        </div>

                                        <div className="flex items-start gap-3 text-sm text-gray-600">
                                            <MapPin
                                                size={17}
                                                className="mt-0.5 shrink-0 text-[#3730A3]"
                                            />
                                            <span className="min-w-0 break-words">
                                                {activity.venue}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </motion.article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
