
"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarDays,
  Loader2,
  MapPin,
  ArrowUpRight,
  CalendarX,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";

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

  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

// Today as a local YYYY-MM-DD string (ISO dates compare correctly as strings)
const getTodayString = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const UpcomingActivities = () => {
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

        const today = getTodayString();

        // Published + upcoming only, nearest first, max 3
        const upcoming = (result.data || [])
          .filter(
            (activity) =>
              activity.status === "PUBLISHED" &&
              activity.activityDate >= today
          )
          .sort((a, b) =>
            String(a.activityDate).localeCompare(String(b.activityDate))
          )
          .slice(0, 3);

        setActivities(upcoming);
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
    <section className="bg-[#F8F7FF] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
      <div className="mx-auto max-w-7xl">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.7 }}
          className="mb-14 flex flex-col justify-between gap-6 sm:flex-row sm:items-end"
        >
          <div className="max-w-2xl">
            <span className="inline-flex rounded-full border border-indigo-100 bg-white px-4 py-2 text-sm font-semibold text-[#3730A3]">
              School Life
            </span>

            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
              Upcoming
              <span className="text-[#3730A3]"> Activities</span>
            </h2>

            <p className="mt-5 text-base leading-8 text-gray-500 sm:text-lg">
              Discover upcoming events and exciting opportunities
              happening in our school community.
            </p>
          </div>

          <Link
            href="/activities"
            className="group inline-flex shrink-0 items-center gap-2 font-semibold text-[#3730A3] transition-colors hover:text-indigo-900"
          >
            View All Activities
            <ArrowUpRight
              size={19}
              className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </Link>
        </motion.div>

        {/* Loading State */}
        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2
              className="h-9 w-9 animate-spin text-[#3730A3]"
              aria-label="Loading upcoming activities"
            />
          </div>
        ) : error ? (
          /* Error State */
          <div className="mx-auto max-w-xl rounded-3xl border border-red-100 bg-white p-10 text-center shadow-sm">
            <p className="font-medium text-red-600">{error}</p>

            <button
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-4 rounded-full bg-[#3730A3] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#312E81]"
            >
              Try Again
            </button>
          </div>
        ) : activities.length === 0 ? (
          /* Empty State */
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: reduceMotion ? 0 : 0.7 }}
            className="rounded-3xl border border-dashed border-indigo-200 bg-white px-5 py-16 text-center"
          >
            <CalendarX className="mx-auto h-11 w-11 text-indigo-300" />

            <h3 className="mt-4 text-xl font-bold text-[#1F2937]">
              No Upcoming Activities
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              There are no scheduled activities right now. Check back
              soon for upcoming events!
            </p>

            <Link
              href="/activities"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#3730A3] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#312E81]"
            >
              View All Activities
              <ArrowUpRight size={17} />
            </Link>
          </motion.div>
        ) : (
          /* Activity Cards */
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
                  delay: reduceMotion ? 0 : index * 0.15,
                }}
                whileHover={
                  reduceMotion
                    ? {}
                    : { y: -7, transition: { duration: 0.25 } }
                }
                className="group overflow-hidden rounded-3xl border border-indigo-50 bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-indigo-100/50"
              >
                {/* Image */}
                <div className="relative h-56 overflow-hidden">
                  {activity.image ? (
                    <Image
                      src={activity.image}
                      alt={activity.title}
                      width={900}
                      height={224}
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
                  <h3 className="text-xl font-bold text-[#1F2937] transition-colors group-hover:text-[#3730A3]">
                    {activity.title}
                  </h3>

                  <div className="mt-5 space-y-3">
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <CalendarDays
                        size={17}
                        className="shrink-0 text-[#3730A3]"
                      />
                      {formatDate(activity.activityDate)}
                    </div>

                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <MapPin
                        size={17}
                        className="shrink-0 text-[#3730A3]"
                      />
                      {activity.venue}
                    </div>
                  </div>

                  <div className="mt-6 border-t border-indigo-50 pt-5">
                    <Link
                      href="/activities"
                      className="inline-flex items-center gap-2 text-sm font-bold text-[#3730A3] transition-all hover:gap-3"
                    >
                      Explore Activity
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}

      </div>
    </section>
  );
};

export default UpcomingActivities;
