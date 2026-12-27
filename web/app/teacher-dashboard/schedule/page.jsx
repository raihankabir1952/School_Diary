
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    Clock,
    BookOpen,
    GraduationCap,
    RefreshCw,
    AlertCircle,
    CalendarClock,
} from "lucide-react";

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const DAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];

const formatDay = (day) => {
    if (!day) return "Unknown";

    return day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();
};

const formatTime = (time) => {
    if (!time) return "-";

    const [hours, minutes] = time.split(":");
    const hour = Number(hours);

    if (Number.isNaN(hour)) return time;

    const period = hour >= 12 ? "PM" : "AM";
    const formattedHour = hour % 12 || 12;

    return `${formattedHour}:${minutes} ${period}`;
};

export default function TeacherSchedulePage() {
    const [routines, setRoutines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchRoutine = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/api/routines/my-routine`,
                {
                    method: "GET",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to load your schedule."
                );
            }

            setRoutines(
                Array.isArray(result.data) ? result.data : []
            );
        } catch (err) {
            setError(
                err.message || "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRoutine();
    }, [fetchRoutine]);

    const sortedRoutines = useMemo(() => {
        return [...routines].sort((a, b) => {
            const dayA = DAYS.indexOf(formatDay(a.day));
            const dayB = DAYS.indexOf(formatDay(b.day));

            if (dayA !== dayB) {
                return dayA - dayB;
            }

            return (a.startTime || "").localeCompare(
                b.startTime || ""
            );
        });
    }, [routines]);

    const groupedRoutines = useMemo(() => {
        return DAYS.map((day) => ({
            day,
            routines: sortedRoutines.filter(
                (routine) => formatDay(routine.day) === day
            ),
        })).filter((group) => group.routines.length > 0);
    }, [sortedRoutines]);

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
                            <CalendarClock size={23} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                My Schedule
                            </h1>

                            <p className="mt-1 text-sm text-gray-500">
                                View your assigned class routines.
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    onClick={fetchRoutine}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 py-2.5 text-sm font-medium text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* Summary Cards */}
            {!loading && !error && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-indigo-100 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500">
                                    Total Classes
                                </p>

                                <h2 className="mt-2 text-3xl font-bold text-gray-900">
                                    {routines.length}
                                </h2>
                            </div>

                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
                                <BookOpen size={23} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-indigo-100 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500">
                                    Active Schedule Days
                                </p>

                                <h2 className="mt-2 text-3xl font-bold text-gray-900">
                                    {groupedRoutines.length}
                                </h2>
                            </div>

                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
                                <CalendarDays size={23} />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-indigo-100 bg-white">
                    <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-[#3730A3]" />

                    <p className="mt-4 text-sm text-gray-500">
                        Loading your schedule...
                    </p>
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
                    <AlertCircle
                        size={30}
                        className="mx-auto text-red-500"
                    />

                    <h3 className="mt-3 font-semibold text-red-800">
                        Unable to Load Schedule
                    </h3>

                    <p className="mt-2 text-sm text-red-600">
                        {error}
                    </p>

                    <button
                        onClick={fetchRoutine}
                        className="mt-4 rounded-lg bg-[#3730A3] px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-800"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Empty State */}
            {!loading && !error && routines.length === 0 && (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-indigo-100 bg-white px-5 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3]">
                        <CalendarClock size={30} />
                    </div>

                    <h3 className="mt-4 text-lg font-semibold text-gray-800">
                        No Schedule Found
                    </h3>

                    <p className="mt-2 max-w-md text-sm text-gray-500">
                        No routines have been assigned to your teacher
                        profile yet.
                    </p>
                </div>
            )}

            {/* Routine Groups */}
            {!loading && !error && routines.length > 0 && (
                <div className="space-y-6">
                    {groupedRoutines.map((group) => (
                        <section
                            key={group.day}
                            className="overflow-hidden rounded-xl border border-indigo-100 bg-white shadow-sm"
                        >
                            {/* Day Header */}
                            <div className="flex items-center gap-3 border-b border-indigo-100 bg-indigo-50/70 px-5 py-4">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#3730A3] text-white">
                                    <CalendarDays size={19} />
                                </div>

                                <div>
                                    <h2 className="font-semibold text-gray-900">
                                        {group.day}
                                    </h2>

                                    <p className="text-xs text-gray-500">
                                        {group.routines.length}{" "}
                                        {group.routines.length === 1
                                            ? "class"
                                            : "classes"}
                                    </p>
                                </div>
                            </div>

                            {/* Routine Table */}
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[700px] text-left">
                                    <thead>
                                        <tr className="border-b border-gray-100 bg-gray-50">
                                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Time
                                            </th>

                                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Subject
                                            </th>

                                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Class
                                            </th>

                                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Section
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {group.routines.map((routine) => (
                                            <tr
                                                key={routine.routineId}
                                                className="border-b border-gray-50 last:border-0 transition hover:bg-indigo-50/30"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                                        <Clock
                                                            size={16}
                                                            className="text-[#3730A3]"
                                                        />

                                                        <span>
                                                            {formatTime(
                                                                routine.startTime
                                                            )}
                                                            {" - "}
                                                            {formatTime(
                                                                routine.endTime
                                                            )}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <BookOpen
                                                            size={16}
                                                            className="shrink-0 text-[#3730A3]"
                                                        />

                                                        <span className="text-sm font-semibold text-gray-800">
                                                            {routine.subjectName ||
                                                                routine.subjectId ||
                                                                "Unknown Subject"}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4 text-sm text-gray-700">
                                                    {routine.className ||
                                                        routine.classId ||
                                                        "-"}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-gray-700">
                                                    {routine.sectionName ||
                                                        routine.sectionId ||
                                                        "-"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}
