"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CalendarDays,
  CalendarX,
  Clock,
  Filter,
  MapPin,
  RefreshCw,
  Search,
  Ticket,
  Trophy,
  X,
} from "lucide-react";

import { SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const CATEGORY_LABELS = {
  SPORTS: "Sports",
  CULTURAL: "Cultural",
  ACADEMIC: "Academic",
  OTHERS: "Others",
};

const CATEGORY_OPTIONS = [
  { value: "ALL", label: "All Categories" },
  { value: "SPORTS", label: "Sports" },
  { value: "CULTURAL", label: "Cultural" },
  { value: "ACADEMIC", label: "Academic" },
  { value: "OTHERS", label: "Others" },
];

const getTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const toDateKey = (value) => {
  const raw = String(value || "");
  return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : raw;
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const raw = String(date);
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T00:00:00`)
    : new Date(date);

  if (Number.isNaN(parsed.getTime())) return raw;

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatTime = (time) => {
  if (!time) return "";

  const [hoursPart, minutesPart = "0"] = String(time).split(":");
  const hours = Number(hoursPart);
  const minutes = Number(minutesPart);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return String(time);

  const parsed = new Date();
  parsed.setHours(hours, minutes, 0, 0);

  return parsed.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const getTimeRange = (activity) => {
  const start = formatTime(activity.startTime);
  const end = formatTime(activity.endTime);

  if (start && end) return `${start} - ${end}`;
  return start || end || "Time not specified";
};

const compareActivitiesAscending = (a, b) => {
  const dateCompare = toDateKey(a.activityDate).localeCompare(
    toDateKey(b.activityDate)
  );

  if (dateCompare !== 0) return dateCompare;

  return String(a.startTime || "").localeCompare(
    String(b.startTime || "")
  );
};

const partitionActivities = (activities) => {
  const today = getTodayString();
  const upcoming = [];
  const past = [];

  activities.forEach((activity) => {
    const activityDate = toDateKey(activity.activityDate);

    if (activityDate && activityDate >= today) {
      upcoming.push(activity);
    } else {
      past.push(activity);
    }
  });

  upcoming.sort(compareActivitiesAscending);
  past.sort((a, b) => -compareActivitiesAscending(a, b));

  return { upcoming, past };
};

function ActivityCard({ activity, isPast = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  const categoryLabel =
    CATEGORY_LABELS[activity.category] || activity.category || "Activity";
  const showImage = Boolean(activity.image) && !imageFailed;

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition duration-300 ${
        isPast
          ? "border-indigo-100/50"
          : "border-indigo-100/70 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
      }`}
    >
      <div className="relative h-48 shrink-0 overflow-hidden bg-indigo-50">
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#3730A3] to-[#6366F1]">
          <CalendarDays size={48} className="text-white/70" />
        </div>

        {showImage && (
          <Image
            src={activity.image}
            alt={activity.title || "Activity"}
            width={900}
            height={192}
            unoptimized
            onError={() => setImageFailed(true)}
            className="relative h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        )}

        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#3730A3] shadow-sm backdrop-blur-sm">
          {categoryLabel}
        </span>

        <span
          className={`absolute right-4 top-4 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur-sm ${
            isPast
              ? "bg-gray-100/95 text-gray-600"
              : "bg-emerald-50/95 text-emerald-700"
          }`}
        >
          {isPast ? "Past" : "Upcoming"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="break-words text-lg font-bold tracking-tight text-[#1F2937]">
          {activity.title || "Untitled Activity"}
        </h3>

        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-500">
          {activity.description || "No description available."}
        </p>

        <div className="mt-auto space-y-2 border-t border-indigo-50 pt-4 text-sm text-gray-600">
          <div className="flex items-start gap-2.5">
            <CalendarDays
              size={16}
              className="mt-0.5 shrink-0 text-[#3730A3]"
            />
            <span>{formatDate(activity.activityDate)}</span>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock size={16} className="mt-0.5 shrink-0 text-[#3730A3]" />
            <span>{getTimeRange(activity)}</span>
          </div>

          <div className="flex items-start gap-2.5">
            <MapPin size={16} className="mt-0.5 shrink-0 text-[#3730A3]" />
            <span className="break-words">
              {activity.venue || "Venue not specified"}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

function ActivityGrid({ activities, isPast = false }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {activities.map((activity, index) => (
        <ActivityCard
          key={activity._id || `${activity.title}-${index}`}
          activity={activity}
          isPast={isPast}
        />
      ))}
    </div>
  );
}

function ActivitySkeletons() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <div
          key={item}
          className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm"
        >
          <div className="h-48 animate-pulse bg-indigo-50" />
          <div className="space-y-3 p-5">
            <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200" />
            <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100" />
            <div className="mt-4 h-4 w-1/2 animate-pulse rounded bg-gray-100" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ParentActivitiesPage() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadActivities = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/activities/published`,
          {
            credentials: "include",
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load activities.");
        }

        if (cancelled) return;

        const published = Array.isArray(result.data)
          ? result.data.filter(
              (activity) => activity.status === "PUBLISHED"
            )
          : [];

        setActivities(published);
        setError("");
      } catch (err) {
        if (cancelled) return;
        setActivities([]);
        setError(err.message || "Failed to load activities.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadActivities();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  const categoryOptions = useMemo(() => {
    const known = new Set(CATEGORY_OPTIONS.map((option) => option.value));
    const extras = [
      ...new Set(
        activities
          .map((activity) => activity.category)
          .filter((value) => value && !known.has(value))
      ),
    ];

    return [
      ...CATEGORY_OPTIONS,
      ...extras.map((value) => ({ value, label: value })),
    ];
  }, [activities]);

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();

    return activities.filter((activity) => {
      if (category !== "ALL" && activity.category !== category) {
        return false;
      }

      if (!query) return true;

      const searchableText = [
        activity.title,
        activity.description,
        activity.category,
        CATEGORY_LABELS[activity.category],
        activity.venue,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [activities, category, search]);

  const { upcoming, past } = useMemo(
    () => partitionActivities(filteredActivities),
    [filteredActivities]
  );

  const hasActiveFilters = category !== "ALL" || search.trim() !== "";

  const clearFilters = () => {
    setCategory("ALL");
    setSearch("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
            <Trophy size={24} />
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
              Activities
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
              Explore upcoming events and revisit past school activities.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={retry}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <SectionCard
        title="Published Activities"
        subtitle="Only activities published by the school are shown here."
      >
        <div className="space-y-4">
          <div>
            <label
              htmlFor="parent-activity-search"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Search
            </label>
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                id="parent-activity-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title, category, venue, or description..."
                className="w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pl-10 pr-10 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 transition hover:bg-white hover:text-gray-600"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <Filter size={16} className="text-[#3730A3]" />
              Category
            </span>

            <div className="flex flex-wrap gap-2">
              {categoryOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCategory(option.value)}
                  aria-pressed={category === option.value}
                  className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    category === option.value
                      ? "bg-[#3730A3] text-white shadow-sm"
                      : "border border-indigo-100 bg-white text-gray-600 hover:bg-indigo-50 hover:text-[#3730A3]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-indigo-100 bg-white px-3.5 py-2 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 sm:ml-auto"
              >
                <X size={15} />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </SectionCard>

      {loading ? (
        <ActivitySkeletons />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
          <AlertCircle className="mx-auto text-red-500" size={34} />
          <h2 className="mt-3 font-semibold text-red-700">
            Failed to load activities
          </h2>
          <p className="mt-1 break-words text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Try Again
          </button>
        </div>
      ) : activities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center sm:py-14">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-400">
            <Ticket size={28} />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#1F2937]">
            No Activities Yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
            There are no published activities right now. Check back soon for
            upcoming events.
          </p>
        </div>
      ) : filteredActivities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center sm:py-14">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-400">
            <CalendarX size={28} />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#1F2937]">
            No Matching Activities
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
            No activities match your current search or category filter.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {upcoming.length > 0 && (
            <section>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-gray-900">
                  Upcoming Activities
                </h2>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-[#3730A3]">
                  {upcoming.length}{" "}
                  {upcoming.length === 1 ? "activity" : "activities"}
                </span>
              </div>
              <ActivityGrid activities={upcoming} />
            </section>
          )}

          {past.length > 0 && (
            <section>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-gray-900">
                  Past Activities
                </h2>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                  {past.length}{" "}
                  {past.length === 1 ? "activity" : "activities"}
                </span>
              </div>
              <ActivityGrid activities={past} isPast />
            </section>
          )}
        </div>
      )}
    </div>
  );
}
