
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    Users,
    GraduationCap,
    School,
    BookOpen,
    ClipboardCheck,
    CalendarDays,
    Activity,
    ArrowUpRight,
    Clock,
    RefreshCw,
    UserPlus,
    AlertCircle,
    Loader2,
} from "lucide-react";

const API_URL = 
typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
const statisticsConfig = [
    {
        key: "totalStudents",
        title: "Total Students",
        icon: GraduationCap,
        color: "bg-indigo-100 text-indigo-600",
        description: "Registered students",
    },
    {
        key: "totalTeachers",
        title: "Total Teachers",
        icon: School,
        color: "bg-sky-100 text-sky-600",
        description: "Registered teachers",
    },
    {
        key: "totalParents",
        title: "Total Parents",
        icon: Users,
        color: "bg-amber-100 text-amber-600",
        description: "Parent accounts",
    },
    {
        key: "totalClasses",
        title: "Total Classes",
        icon: BookOpen,
        color: "bg-purple-100 text-purple-600",
        description: "Available classes",
    },
    {
        key: "todayAttendance",
        title: "Today's Attendance",
        icon: ClipboardCheck,
        color: "bg-emerald-100 text-emerald-600",
        description: "Students present today",
    },
    {
        key: "pendingLeaves",
        title: "Pending Leaves",
        icon: CalendarDays,
        color: "bg-orange-100 text-orange-600",
        description: "Awaiting approval",
    },
    {
        key: "totalActivities",
        title: "Total Activities",
        icon: Activity,
        color: "bg-pink-100 text-pink-600",
        description: "Published activities",
    },
];

const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const DashboardPage = () => {
    const [statistics, setStatistics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchStatistics = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API_URL}/api/statistics`, {
                method: "GET",
                credentials: "include",
                cache: "no-store",
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to load dashboard statistics."
                );
            }

            setStatistics(result.data);
        } catch (err) {
            console.error("Dashboard Statistics Error:", err);
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStatistics();
    }, [fetchStatistics]);

    const getStatisticValue = (key) => {
        if (!statistics) return "0";

        if (key === "todayAttendance") {
            return `${statistics.todayAttendance?.percentage ?? 0}%`;
        }

        return (statistics[key] ?? 0).toLocaleString("en-BD");
    };

    const getStatisticDescription = (key, defaultDescription) => {
        if (!statistics) return defaultDescription;

        if (key === "todayAttendance") {
            const attendance = statistics.todayAttendance || {};

            return `${attendance.present ?? 0} present · ${
                attendance.absent ?? 0
            } absent`;
        }

        if (key === "pendingLeaves") {
            return "Need your attention";
        }

        return defaultDescription;
    };

    return (
        <div className="space-y-6">
            {/* Welcome Section */}
            <section className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h2 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                        Welcome back, Administrator!
                    </h2>

                    <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                        Here's what's happening in your school today.
                    </p>
                </div>

                <button
                    onClick={fetchStatistics}
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-fit"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </section>

            {/* Error Message */}
            {error && (
                <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div className="flex items-start gap-2.5">
                        <AlertCircle
                            size={18}
                            className="mt-0.5 shrink-0 text-red-600"
                        />
                        <p className="break-words text-sm text-red-700">{error}</p>
                    </div>

                    <button
                        onClick={fetchStatistics}
                        className="inline-flex shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Statistics */}
            <section>
                <div className="mb-5">
                    <h3 className="text-lg font-bold tracking-tight text-[#1F2937]">
                        School Overview
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-gray-500">
                        A live overview of your school statistics.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
                    {statisticsConfig.map((item) => {
                        const Icon = item.icon;

                        return (
                            <div
                                key={item.key}
                                className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div className={`rounded-xl p-3 ${item.color}`}>
                                        <Icon size={22} />
                                    </div>

                                    <ArrowUpRight
                                        size={18}
                                        className="shrink-0 text-gray-300"
                                    />
                                </div>

                                <p className="mt-4 text-sm font-medium text-gray-500">
                                    {item.title}
                                </p>

                                <h4 className="mt-1 text-2xl font-bold tracking-tight text-[#1F2937]">
                                    {loading && !statistics
                                        ? "..."
                                        : getStatisticValue(item.key)}
                                </h4>

                                <p className="mt-2 text-xs text-gray-400">
                                    {getStatisticDescription(
                                        item.key,
                                        item.description
                                    )}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Recent Students & Quick Actions */}
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                {/* Recently Added Students */}
                <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h3 className="text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
                                Recently Added Students
                            </h3>

                            <p className="mt-1 text-sm leading-relaxed text-gray-500">
                                Latest student registrations.
                            </p>
                        </div>

                        <Link
                            href="/dashboard/students"
                            className="shrink-0 text-sm font-semibold text-[#3730A3] hover:underline"
                        >
                            View All
                        </Link>
                    </div>

                    {loading && !statistics ? (
                        <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                            <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                            Loading students...
                        </div>
                    ) : statistics?.recentStudents?.length > 0 ? (
                        <div className="space-y-4">
                            {statistics.recentStudents.map((student) => (
                                <div
                                    key={student.studentId}
                                    className="flex items-center gap-3.5 rounded-xl border border-indigo-50 bg-[#F8F7FF] p-3.5 sm:gap-4 sm:p-4"
                                >
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                                        <GraduationCap size={19} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <h4 className="truncate text-sm font-semibold text-[#1F2937]">
                                            {student.name || "Unnamed Student"}
                                        </h4>

                                        <p className="mt-1 break-words text-xs text-gray-500">
                                            {student.studentId || "N/A"}
                                            {" · "}
                                            {student.className || "Class N/A"}
                                            {" - "}
                                            {student.sectionName || "N/A"}
                                        </p>
                                    </div>

                                    <div className="hidden shrink-0 items-center gap-1 text-xs text-gray-400 sm:flex">
                                        <Clock size={13} />
                                        {formatDate(student.createdAt)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3]">
                                <UserPlus size={22} />
                            </div>

                            <p className="mt-3 text-sm font-semibold text-[#1F2937]">
                                No student registrations found.
                            </p>
                            <p className="mt-1 text-sm text-gray-500">
                                Recently added students will appear here.
                            </p>
                        </div>
                    )}
                </div>

                {/* Quick Actions */}
                <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
                    <h3 className="text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
                        Quick Actions
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-gray-500">
                        Frequently used actions.
                    </p>

                    <div className="mt-5 space-y-2.5">
                        <Link
                            href="/dashboard/students/add"
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                        >
                            + Add New Student
                        </Link>

                        <Link
                            href="/dashboard/teachers"
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                        >
                            + Manage Teachers
                        </Link>

                        <Link
                            href="/dashboard/notices"
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                        >
                            + Manage Notices
                        </Link>

                        <Link
                            href="/dashboard/activities"
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                        >
                            + Manage Activities
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default DashboardPage;
