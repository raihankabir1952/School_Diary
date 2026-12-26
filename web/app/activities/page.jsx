
"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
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
        <section className="min-h-screen bg-[#F8F7FF] px-5 pb-20 pt-36 sm:px-8 lg:px-12 lg:pt-44">
            <div className="mx-auto max-w-7xl space-y-10">

                {/* Page Header */}
                <div className="text-center">
                    <span className="inline-flex rounded-full border border-indigo-100 bg-white px-4 py-2 text-sm font-semibold text-[#3730A3]">
                        School Life
                    </span>

                    <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#1F2937] sm:text-5xl">
                        Activities
                        <span className="text-[#3730A3]"> Board</span>
                    </h1>

                    <p className="mx-auto mt-4 max-w-2xl text-gray-500">
                        Discover upcoming events, programs and exciting
                        opportunities happening in our school community.
                    </p>
                </div>

                {/* Activity List */}
                {loading ? (
                    <div className="flex min-h-64 items-center justify-center">
                        <Loader2
                            className="h-9 w-9 animate-spin text-[#3730A3]"
                            aria-label="Loading activities"
                        />
                    </div>
                ) : error ? (
                    <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
                        <p className="font-medium text-red-600">{error}</p>

                        <button
                            onClick={() => setReloadKey((key) => key + 1)}
                            className="mt-4 rounded-full bg-[#3730A3] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#312E81]"
                        >
                            Try Again
                        </button>
                    </div>
                ) : activities.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-indigo-200 bg-white px-5 py-20 text-center">
                        <Ticket className="mx-auto h-11 w-11 text-indigo-300" />

                        <h2 className="mt-4 text-xl font-bold text-[#1F2937]">
                            No Activities Yet
                        </h2>

                        <p className="mt-2 text-sm text-gray-500">
                            There are no published activities right now. Check
                            back soon for upcoming events!
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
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
                                className="group overflow-hidden rounded-3xl border border-indigo-50 bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-indigo-100/50"
                            >
                                {/* Image */}
                                <div className="relative h-52 overflow-hidden">
                                    {activity.image ? (
                                        <Image
                                            src={activity.image}
                                            alt={activity.title}
                                            width={900}
                                            height={208}
                                            unoptimized
                                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#3730A3] to-[#6366F1]">
                                            <CalendarDays
                                                size={54}
                                                className="text-white/70"
                                            />
                                        </div>
                                    )}

                                    <span className="absolute left-5 top-5 rounded-full bg-white/95 px-4 py-2 text-xs font-bold text-[#3730A3] shadow-sm backdrop-blur-sm">
                                        {categoryLabels[activity.category] ||
                                            activity.category}
                                    </span>
                                </div>

                                {/* Content */}
                                <div className="p-6">
                                    <h2 className="text-xl font-bold text-[#1F2937] transition-colors group-hover:text-[#3730A3]">
                                        {activity.title}
                                    </h2>

                                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-gray-500">
                                        {activity.description}
                                    </p>

                                    <div className="mt-5 space-y-3">
                                        <div className="flex items-start gap-3 text-sm text-gray-500">
                                            <CalendarDays
                                                size={17}
                                                className="mt-0.5 shrink-0 text-[#3730A3]"
                                            />
                                            {formatDate(activity.activityDate)}
                                        </div>

                                        <div className="flex items-start gap-3 text-sm text-gray-500">
                                            <Clock
                                                size={17}
                                                className="mt-0.5 shrink-0 text-[#3730A3]"
                                            />
                                            {activity.startTime} -{" "}
                                            {activity.endTime}
                                        </div>

                                        <div className="flex items-start gap-3 text-sm text-gray-500">
                                            <MapPin
                                                size={17}
                                                className="mt-0.5 shrink-0 text-[#3730A3]"
                                            />
                                            {activity.venue}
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
