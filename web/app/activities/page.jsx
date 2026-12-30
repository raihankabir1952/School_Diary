
"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
    AlertCircle,
    ArrowRight,
    CalendarDays,
    Clock,
    Filter,
    MapPin,
    Search,
    Ticket,
    Loader2,
    RotateCcw,
    SlidersHorizontal,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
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

const getToday = () => {
    const now = new Date();

    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

export default function ActivitiesPage() {
    const reduceMotion = useReducedMotion();

    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    // Filter states
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("ALL");
    const [selectedDate, setSelectedDate] = useState("ALL");
    const [sortOrder, setSortOrder] = useState("UPCOMING_FIRST");

    // Fetch published activities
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

                setActivities(published);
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

    // Filter and sort activities
    const filteredActivities = useMemo(() => {
        const today = getToday();
        const search = searchTerm.trim().toLowerCase();

        let result = activities.filter((activity) => {
            const title = String(activity.title || "").toLowerCase();
            const description = String(activity.description || "").toLowerCase();
            const category = activity.category;
            const activityDate = String(activity.activityDate || "");

            // Search filter
            const matchesSearch =
                !search ||
                title.includes(search) ||
                description.includes(search);

            // Category filter
            const matchesCategory =
                selectedCategory === "ALL" ||
                category === selectedCategory;

            // Date filter
            const matchesDate =
                selectedDate === "ALL" ||
                (selectedDate === "UPCOMING" && activityDate >= today) ||
                (selectedDate === "PAST" && activityDate < today);

            return matchesSearch && matchesCategory && matchesDate;
        });

        // Sorting
        result.sort((a, b) => {
            const dateA = String(a.activityDate || "");
            const dateB = String(b.activityDate || "");

            if (sortOrder === "NEWEST_FIRST") {
                return String(b.createdAt || "").localeCompare(
                    String(a.createdAt || "")
                );
            }

            if (sortOrder === "OLDEST_FIRST") {
                return String(a.createdAt || "").localeCompare(
                    String(b.createdAt || "")
                );
            }

            if (sortOrder === "UPCOMING_FIRST") {
                const aUpcoming = dateA >= today;
                const bUpcoming = dateB >= today;

                if (aUpcoming && !bUpcoming) return -1;
                if (!aUpcoming && bUpcoming) return 1;

                if (aUpcoming && bUpcoming) {
                    return dateA.localeCompare(dateB);
                }

                return dateB.localeCompare(dateA);
            }

            return 0;
        });

        return result;
    }, [
        activities,
        searchTerm,
        selectedCategory,
        selectedDate,
        sortOrder,
    ]);

    // Reset all filters
    const handleResetFilters = () => {
        setSearchTerm("");
        setSelectedCategory("ALL");
        setSelectedDate("ALL");
        setSortOrder("UPCOMING_FIRST");
    };

    const hasActiveFilters =
        searchTerm.trim() !== "" ||
        selectedCategory !== "ALL" ||
        selectedDate !== "ALL" ||
        sortOrder !== "UPCOMING_FIRST";

    return (
        <section className="min-h-screen bg-[#F8F7FF] px-4 pb-20 pt-28 sm:px-6 lg:px-8 lg:pt-36">
            <div className="mx-auto w-full max-w-6xl space-y-7">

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

                {/* Filters */}
                {!loading && !error && activities.length > 0 && (
                    <div className="rounded-2xl border border-indigo-100/70 bg-white p-4 shadow-sm sm:p-5">

                        {/* Filter Header */}
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
                                    <SlidersHorizontal size={18} />
                                </span>

                                <div>
                                    <h2 className="text-sm font-bold text-[#1F2937]">
                                        Find Activities
                                    </h2>
                                    <p className="text-xs text-gray-500">
                                        Search, filter and sort activities
                                    </p>
                                </div>
                            </div>

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                                >
                                    <RotateCcw size={14} />
                                    Reset Filters
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

                            {/* Search */}
                            <div className="sm:col-span-2 lg:col-span-1">
                                <label
                                    htmlFor="activity-search"
                                    className="mb-2 block text-xs font-semibold text-gray-600"
                                >
                                    Search Activities
                                </label>

                                <div className="relative">
                                    <Search
                                        size={17}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    />

                                    <input
                                        id="activity-search"
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) =>
                                            setSearchTerm(e.target.value)
                                        }
                                        placeholder="Search by name..."
                                        className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                                    />
                                </div>
                            </div>

                            {/* Category */}
                            <div>
                                <label
                                    htmlFor="activity-category"
                                    className="mb-2 block text-xs font-semibold text-gray-600"
                                >
                                    Category
                                </label>

                                <select
                                    id="activity-category"
                                    value={selectedCategory}
                                    onChange={(e) =>
                                        setSelectedCategory(e.target.value)
                                    }
                                    className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                                >
                                    <option value="ALL">All Categories</option>
                                    <option value="SPORTS">Sports</option>
                                    <option value="CULTURAL">Cultural</option>
                                    <option value="ACADEMIC">Academic</option>
                                    <option value="OTHERS">Others</option>
                                </select>
                            </div>

                            {/* Date */}
                            <div>
                                <label
                                    htmlFor="activity-date"
                                    className="mb-2 block text-xs font-semibold text-gray-600"
                                >
                                    Activity Date
                                </label>

                                <select
                                    id="activity-date"
                                    value={selectedDate}
                                    onChange={(e) =>
                                        setSelectedDate(e.target.value)
                                    }
                                    className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                                >
                                    <option value="ALL">All Activities</option>
                                    <option value="UPCOMING">Upcoming</option>
                                    <option value="PAST">Past</option>
                                </select>
                            </div>

                            {/* Sorting */}
                            <div>
                                <label
                                    htmlFor="activity-sort"
                                    className="mb-2 block text-xs font-semibold text-gray-600"
                                >
                                    Sort By
                                </label>

                                <select
                                    id="activity-sort"
                                    value={sortOrder}
                                    onChange={(e) =>
                                        setSortOrder(e.target.value)
                                    }
                                    className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100"
                                >
                                    <option value="UPCOMING_FIRST">
                                        Upcoming First
                                    </option>
                                    <option value="NEWEST_FIRST">
                                        Newest First
                                    </option>
                                    <option value="OLDEST_FIRST">
                                        Oldest First
                                    </option>
                                </select>
                            </div>
                        </div>

                        {/* Results Count */}
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-50 pt-4">
                            <p className="text-xs text-gray-500">
                                Showing{" "}
                                <span className="font-bold text-[#3730A3]">
                                    {filteredActivities.length}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-gray-700">
                                    {activities.length}
                                </span>{" "}
                                activities
                            </p>

                            {hasActiveFilters && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3730A3]">
                                    <Filter size={13} />
                                    Filters applied
                                </span>
                            )}
                        </div>
                    </div>
                )}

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
                ) : filteredActivities.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-indigo-200 bg-white px-5 py-12 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                            <Search className="h-7 w-7" />
                        </div>

                        <h2 className="mt-4 text-lg font-semibold text-[#1F2937]">
                            No Matching Activities
                        </h2>

                        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
                            We couldn't find any activities matching your
                            search or selected filters.
                        </p>

                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
                        >
                            <RotateCcw size={15} />
                            Clear Filters
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredActivities.map((activity, index) => (
                            <Link
                                key={activity._id}
                                href={`/activities/${activity._id}`}
                                className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3730A3] focus-visible:ring-offset-2"
                            >
                                <motion.article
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
                                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-indigo-100/70 bg-white shadow-sm transition-shadow duration-300 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/60"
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

                                        {/* View Details */}
                                        <div className="mt-5 flex items-center justify-between border-t border-indigo-50 pt-4 text-sm font-semibold text-[#3730A3]">
                                            <span>View Details</span>
                                            <ArrowRight
                                                size={17}
                                                className="transition-transform group-hover:translate-x-1"
                                            />
                                        </div>
                                    </div>
                                </motion.article>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
