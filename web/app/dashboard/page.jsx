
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
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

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
        <div className="space-y-8">
            {/* Welcome Section */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                        Welcome back, Administrator!
                    </h2>

                    <p className="mt-2 text-sm text-gray-500 sm:text-base">
                        Here's what's happening in your school today.
                    </p>
                </div>

                <button
                    onClick={fetchStatistics}
                    disabled={loading}
                    className="inline-flex w-fit items-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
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
                <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-red-600">{error}</p>

                    <button
                        onClick={fetchStatistics}
                        className="text-sm font-semibold text-red-700 hover:underline"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Statistics */}
            <section>
                <div className="mb-5">
                    <h3 className="text-lg font-bold text-gray-900">
                        School Overview
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                        A live overview of your school statistics.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {statisticsConfig.map((item) => {
                        const Icon = item.icon;

                        return (
                            <div
                                key={item.key}
                                className="rounded-2xl border border-indigo-50 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                            >
                                <div className="flex items-center justify-between">
                                    <div className={`rounded-xl p-3 ${item.color}`}>
                                        <Icon size={23} />
                                    </div>

                                    <ArrowUpRight
                                        size={19}
                                        className="text-gray-400"
                                    />
                                </div>

                                <p className="mt-5 text-sm font-medium text-gray-500">
                                    {item.title}
                                </p>

                                <h4 className="mt-1 text-2xl font-bold text-gray-900">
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
                <div className="rounded-2xl border border-indigo-50 bg-white p-6 shadow-sm xl:col-span-2">
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-bold text-gray-900">
                                Recently Added Students
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Latest student registrations.
                            </p>
                        </div>

                        <Link
                            href="/dashboard/students"
                            className="text-sm font-semibold text-[#3730A3] hover:underline"
                        >
                            View All
                        </Link>
                    </div>

                    {loading && !statistics ? (
                        <div className="py-8 text-center text-sm text-gray-400">
                            Loading students...
                        </div>
                    ) : statistics?.recentStudents?.length > 0 ? (
                        <div className="space-y-5">
                            {statistics.recentStudents.map((student) => (
                                <div
                                    key={student.studentId}
                                    className="flex items-center gap-4"
                                >
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3]">
                                        <GraduationCap size={19} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <h4 className="truncate text-sm font-semibold text-gray-800">
                                            {student.name || "Unnamed Student"}
                                        </h4>

                                        <p className="mt-1 text-xs text-gray-500">
                                            {student.studentId || "N/A"}
                                            {" · "}
                                            {student.className || "Class N/A"}
                                            {" - "}
                                            {student.sectionName || "N/A"}
                                        </p>
                                    </div>

                                    <div className="hidden items-center gap-1 text-xs text-gray-400 sm:flex">
                                        <Clock size={13} />
                                        {formatDate(student.createdAt)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-8 text-center">
                            <UserPlus
                                size={30}
                                className="mx-auto text-gray-300"
                            />

                            <p className="mt-3 text-sm text-gray-500">
                                No student registrations found.
                            </p>
                        </div>
                    )}
                </div>

                {/* Quick Actions */}
                <div className="rounded-2xl border border-indigo-50 bg-white p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900">
                        Quick Actions
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                        Frequently used actions.
                    </p>

                    <div className="mt-6 space-y-3">
                        <Link
                            href="/dashboard/students/add"
                            className="block w-full rounded-xl bg-[#3730A3] px-4 py-3 text-left text-sm font-semibold text-white transition hover:bg-indigo-800"
                        >
                            + Add New Student
                        </Link>

                        <Link
                            href="/dashboard/teachers"
                            className="block w-full rounded-xl border border-indigo-100 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-indigo-50"
                        >
                            + Manage Teachers
                        </Link>

                        <Link
                            href="/dashboard/notices"
                            className="block w-full rounded-xl border border-indigo-100 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-indigo-50"
                        >
                            + Manage Notices
                        </Link>

                        <Link
                            href="/dashboard/activities"
                            className="block w-full rounded-xl border border-indigo-100 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-indigo-50"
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
