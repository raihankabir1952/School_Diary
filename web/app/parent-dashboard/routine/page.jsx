
"use client";

import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    Clock,
    RefreshCw,
    BookOpen,
    GraduationCap,
    UserRound,
    AlertCircle,
    Users,
} from "lucide-react";

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const WEEK_DAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];

export default function ParentRoutinePage() {
    const [children, setChildren] = useState([]);
    const [selectedStudentId, setSelectedStudentId] = useState("");

    const [routines, setRoutines] = useState([]);

    const [childrenLoading, setChildrenLoading] = useState(true);
    const [routineLoading, setRoutineLoading] = useState(false);

    const [childrenError, setChildrenError] = useState("");
    const [routineError, setRoutineError] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    const selectedChild = useMemo(
        () =>
            children.find(
                (child) => child.studentId === selectedStudentId
            ),
        [children, selectedStudentId]
    );

    // Fetch parent's linked children
    useEffect(() => {
        const fetchChildren = async () => {
            try {
                setChildrenLoading(true);
                setChildrenError("");

                const response = await fetch(
                    `${API_URL}/api/parents/children`,
                    {
                        method: "GET",
                        credentials: "include",
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to load children."
                    );
                }

                const childrenData = Array.isArray(result.data)
                    ? result.data
                    : [];

                setChildren(childrenData);

                if (childrenData.length > 0) {
                    setSelectedStudentId((currentId) => {
                        const stillLinked = childrenData.some(
                            (child) => child.studentId === currentId
                        );

                        return stillLinked
                            ? currentId
                            : childrenData[0].studentId;
                    });
                } else {
                    setSelectedStudentId("");
                }
            } catch (error) {
                setChildrenError(
                    error.message || "Unable to load linked children."
                );
            } finally {
                setChildrenLoading(false);
            }
        };

        fetchChildren();
    }, []);

    // Fetch selected child's routine
    useEffect(() => {
        if (!selectedStudentId) {
            setRoutines([]);
            setRoutineError("");
            return;
        }

        let isMounted = true;

        const fetchRoutine = async () => {
            try {
                setRoutineLoading(true);
                setRoutineError("");
                setRoutines([]);

                const response = await fetch(
                    `${API_URL}/api/routines/parent/${encodeURIComponent(
                        selectedStudentId
                    )}`,
                    {
                        method: "GET",
                        credentials: "include",
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Failed to load routine."
                    );
                }

                if (isMounted) {
                    setRoutines(
                        Array.isArray(result.data) ? result.data : []
                    );
                }
            } catch (error) {
                if (isMounted) {
                    setRoutineError(
                        error.message || "Unable to load child's routine."
                    );
                }
            } finally {
                if (isMounted) {
                    setRoutineLoading(false);
                }
            }
        };

        fetchRoutine();

        return () => {
            isMounted = false;
        };
    }, [selectedStudentId, refreshKey]);

    // Group routines by weekday
    const groupedRoutines = useMemo(() => {
        const groups = {};

        routines.forEach((routine) => {
            const day = routine.day || "Other";

            if (!groups[day]) {
                groups[day] = [];
            }

            groups[day].push(routine);
        });

        Object.keys(groups).forEach((day) => {
            groups[day].sort((a, b) =>
                (a.startTime || "").localeCompare(b.startTime || "")
            );
        });

        return groups;
    }, [routines]);

    const sortedDays = useMemo(() => {
        return Object.keys(groupedRoutines).sort((a, b) => {
            const aIndex = WEEK_DAYS.indexOf(a);
            const bIndex = WEEK_DAYS.indexOf(b);

            if (aIndex === -1) return 1;
            if (bIndex === -1) return -1;

            return aIndex - bIndex;
        });
    }, [groupedRoutines]);

    const handleRefresh = () => {
        setRefreshKey((current) => current + 1);
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                            <CalendarDays size={22} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                Class Routine
                            </h1>
                            <p className="mt-1 text-sm text-gray-500">
                                View your child's weekly class schedule.
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={!selectedStudentId || routineLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={routineLoading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* Children Loading */}
            {childrenLoading && (
                <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-700" />
                    <p className="mt-3 text-sm text-gray-500">
                        Loading your children...
                    </p>
                </div>
            )}

            {/* Children Error */}
            {!childrenLoading && childrenError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                    <div className="flex items-start gap-3">
                        <AlertCircle
                            size={20}
                            className="mt-0.5 text-red-600"
                        />

                        <div>
                            <p className="font-semibold text-red-700">
                                Unable to load children
                            </p>
                            <p className="mt-1 text-sm text-red-600">
                                {childrenError}
                            </p>

                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="mt-3 text-sm font-semibold text-red-700 underline"
                            >
                                Try again
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* No Linked Children */}
            {!childrenLoading &&
                !childrenError &&
                children.length === 0 && (
                    <div className="rounded-xl border border-gray-200 bg-white px-6 py-12 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                            <Users size={26} />
                        </div>

                        <h2 className="mt-4 text-lg font-semibold text-gray-900">
                            No linked children found
                        </h2>

                        <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                            There are currently no student profiles linked
                            to your parent account.
                        </p>
                    </div>
                )}

            {/* Main Content */}
            {!childrenLoading &&
                !childrenError &&
                children.length > 0 && (
                    <>
                        {/* Child Selector */}
                        <div className="rounded-xl border border-gray-200 bg-white p-5">
                            <div className="mb-3 flex items-center gap-2">
                                <UserRound
                                    size={18}
                                    className="text-indigo-700"
                                />
                                <h2 className="font-semibold text-gray-900">
                                    Select Child
                                </h2>
                            </div>

                            <select
                                value={selectedStudentId}
                                onChange={(event) =>
                                    setSelectedStudentId(event.target.value)
                                }
                                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 sm:max-w-md"
                            >
                                {children.map((child) => (
                                    <option
                                        key={child.studentId}
                                        value={child.studentId}
                                    >
                                        {child.name} ({child.studentId})
                                    </option>
                                ))}
                            </select>

                            {selectedChild && (
                                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-indigo-50 p-4">
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Student Name
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-900">
                                            {selectedChild.name}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Student ID
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-900">
                                            {selectedChild.studentId}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Class
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-900">
                                            {selectedChild.className || "N/A"}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Section
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-900">
                                            {selectedChild.sectionName || "N/A"}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Roll Number
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-900">
                                            {selectedChild.rollNumber ?? "N/A"}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Routine Summary */}
                        {!routineLoading &&
                            !routineError &&
                            routines.length > 0 && (
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <div className="rounded-xl border border-gray-200 bg-white p-5">
                                        <div className="flex items-center justify-between">
                                            <p className="text-sm text-gray-500">
                                                Total Classes
                                            </p>
                                            <BookOpen
                                                size={20}
                                                className="text-indigo-600"
                                            />
                                        </div>
                                        <p className="mt-2 text-2xl font-bold text-gray-900">
                                            {routines.length}
                                        </p>
                                    </div>

                                    <div className="rounded-xl border border-gray-200 bg-white p-5">
                                        <div className="flex items-center justify-between">
                                            <p className="text-sm text-gray-500">
                                                Active Days
                                            </p>
                                            <CalendarDays
                                                size={20}
                                                className="text-indigo-600"
                                            />
                                        </div>
                                        <p className="mt-2 text-2xl font-bold text-gray-900">
                                            {sortedDays.length}
                                        </p>
                                    </div>

                                    <div className="rounded-xl border border-gray-200 bg-white p-5">
                                        <div className="flex items-center justify-between">
                                            <p className="text-sm text-gray-500">
                                                Selected Student
                                            </p>
                                            <GraduationCap
                                                size={20}
                                                className="text-indigo-600"
                                            />
                                        </div>
                                        <p className="mt-2 truncate text-lg font-bold text-gray-900">
                                            {selectedChild?.name}
                                        </p>
                                    </div>
                                </div>
                            )}

                        {/* Routine Loading */}
                        {routineLoading && (
                            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
                                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-700" />
                                <p className="mt-3 text-sm text-gray-500">
                                    Loading class routine...
                                </p>
                            </div>
                        )}

                        {/* Routine Error */}
                        {!routineLoading && routineError && (
                            <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                                <div className="flex items-start gap-3">
                                    <AlertCircle
                                        size={20}
                                        className="mt-0.5 text-red-600"
                                    />

                                    <div>
                                        <p className="font-semibold text-red-700">
                                            Unable to load routine
                                        </p>
                                        <p className="mt-1 text-sm text-red-600">
                                            {routineError}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={handleRefresh}
                                            className="mt-3 text-sm font-semibold text-red-700 underline"
                                        >
                                            Try again
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Empty Routine */}
                        {!routineLoading &&
                            !routineError &&
                            routines.length === 0 && (
                                <div className="rounded-xl border border-gray-200 bg-white px-6 py-12 text-center">
                                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                                        <CalendarDays size={26} />
                                    </div>

                                    <h2 className="mt-4 text-lg font-semibold text-gray-900">
                                        No routine available
                                    </h2>

                                    <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                                        No class routine has been added for{" "}
                                        {selectedChild?.name || "this student"}{" "}
                                        yet.
                                    </p>
                                </div>
                            )}

                        {/* Routine by Day */}
                        {!routineLoading &&
                            !routineError &&
                            routines.length > 0 && (
                                <div className="space-y-5">
                                    {sortedDays.map((day) => (
                                        <div
                                            key={day}
                                            className="overflow-hidden rounded-xl border border-gray-200 bg-white"
                                        >
                                            <div className="flex items-center gap-2 border-b border-gray-100 bg-indigo-50 px-5 py-4">
                                                <CalendarDays
                                                    size={19}
                                                    className="text-indigo-700"
                                                />
                                                <h2 className="font-semibold text-indigo-900">
                                                    {day}
                                                </h2>
                                                <span className="ml-auto rounded-full bg-white px-3 py-1 text-xs font-medium text-indigo-700">
                                                    {groupedRoutines[day].length}{" "}
                                                    {groupedRoutines[day].length === 1
                                                        ? "Class"
                                                        : "Classes"}
                                                </span>
                                            </div>

                                            <div className="overflow-x-auto">
                                                <table className="w-full min-w-[650px] text-left">
                                                    <thead>
                                                        <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                                                            <th className="px-5 py-3 font-semibold">
                                                                Time
                                                            </th>
                                                            <th className="px-5 py-3 font-semibold">
                                                                Subject
                                                            </th>
                                                            <th className="px-5 py-3 font-semibold">
                                                                Teacher
                                                            </th>
                                                            <th className="px-5 py-3 font-semibold">
                                                                Class
                                                            </th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        {groupedRoutines[
                                                            day
                                                        ].map((routine) => (
                                                            <tr
                                                                key={
                                                                    routine.routineId
                                                                }
                                                                className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                                                            >
                                                                <td className="px-5 py-4">
                                                                    <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                                                        <Clock
                                                                            size={15}
                                                                            className="text-indigo-600"
                                                                        />
                                                                        <span>
                                                                            {routine.startTime}{" "}
                                                                            -{" "}
                                                                            {routine.endTime}
                                                                        </span>
                                                                    </div>
                                                                </td>

                                                                <td className="px-5 py-4">
                                                                    <p className="text-sm font-semibold text-gray-900">
                                                                        {routine.subjectName ||
                                                                            routine.subjectId ||
                                                                            "N/A"}
                                                                    </p>
                                                                </td>

                                                                <td className="px-5 py-4 text-sm text-gray-600">
                                                                    {routine.teacherName ||
                                                                        routine.teacherId ||
                                                                        "N/A"}
                                                                </td>

                                                                <td className="px-5 py-4 text-sm text-gray-600">
                                                                    {routine.className ||
                                                                        selectedChild?.className ||
                                                                        "N/A"}
                                                                    {" - "}
                                                                    {routine.sectionName ||
                                                                        selectedChild?.sectionName ||
                                                                        "N/A"}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                    </>
                )}
        </div>
    );
}
