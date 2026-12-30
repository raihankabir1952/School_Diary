"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  GraduationCap,
  School,
  BookOpen,
  ClipboardCheck,
  CalendarDays,
  Activity,
  Clock,
  RefreshCw,
  UserPlus,
  AlertCircle,
  Bell,
  LayoutDashboard,
} from "lucide-react";
import {
  Badge,
  EmptyState,
  LoadingState,
  PageHeader,
  ProgressRow,
  QuickActions,
  SectionCard,
  StatCard,
} from "@/components/dashboard/widgets";
import FinancialSummary from "@/components/dashboard/FinancialSummary";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const statisticsConfig = [
  {
    key: "totalStudents",
    title: "Total Students",
    icon: GraduationCap,
    color: "bg-indigo-50 text-[#3730A3]",
    description: "Registered students",
  },
  {
    key: "totalTeachers",
    title: "Total Teachers",
    icon: School,
    color: "bg-sky-50 text-sky-600",
    description: "Registered teachers",
  },
  {
    key: "totalParents",
    title: "Total Parents",
    icon: Users,
    color: "bg-amber-50 text-amber-600",
    description: "Parent accounts",
  },
  {
    key: "totalClasses",
    title: "Total Classes",
    icon: BookOpen,
    color: "bg-violet-50 text-violet-600",
    description: "Available classes",
  },
  {
    key: "todayAttendance",
    title: "Today's Attendance",
    icon: ClipboardCheck,
    color: "bg-emerald-50 text-emerald-600",
    description: "Students present today",
  },
  {
    key: "pendingLeaves",
    title: "Pending Leaves",
    icon: CalendarDays,
    color: "bg-orange-50 text-orange-600",
    description: "Awaiting approval",
  },
  {
    key: "totalActivities",
    title: "Total Activities",
    icon: Activity,
    color: "bg-pink-50 text-pink-600",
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

const getInitial = (name = "") => name.trim().charAt(0).toUpperCase() || "S";

const DashboardPage = () => {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [financialRefreshKey, setFinancialRefreshKey] = useState(0);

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
    const timer = setTimeout(fetchStatistics, 0);
    return () => clearTimeout(timer);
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

  const attendance = statistics?.todayAttendance || {};
  const attendancePercentage = Number(attendance.percentage ?? 0);

  const handleRefresh = () => {
    fetchStatistics();
    setFinancialRefreshKey((key) => key + 1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="School operations · Overview"
        title="Welcome back, Administrator!"
        subtitle="Here's what's happening in your school today. Monitor key numbers and jump into frequent tasks."
        icon={LayoutDashboard}
        actions={
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2DEF3] bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-[0_1px_2px_rgba(17,24,39,0.04)] transition hover:border-[#CBC4EC] hover:bg-[#F5F3FF] disabled:cursor-not-allowed disabled:opacity-60 sm:w-fit"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        }
      />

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
            onClick={handleRefresh}
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Statistics */}
      <section aria-labelledby="school-overview-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="school-overview-heading"
              className="text-lg font-semibold tracking-tight text-[#111827]"
            >
              School at a glance
            </h2>

            <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">
              A live overview of your school statistics.
            </p>
          </div>

          <Badge className="bg-indigo-50 text-[#3730A3] ring-1 ring-inset ring-indigo-100">
            <span
              className="mr-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            Live overview
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statisticsConfig.map((item) => (
            <StatCard
              key={item.key}
              title={item.title}
              value={
                loading && !statistics
                  ? "..."
                  : getStatisticValue(item.key)
              }
              sub={getStatisticDescription(item.key, item.description)}
              icon={item.icon}
              color={item.color}
            />
          ))}
        </div>
      </section>

      {/* Financial Summary */}
      <FinancialSummary refreshKey={financialRefreshKey} />

      {/* Recent Students, Attendance & Quick Actions */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard
            title="Recently Added Students"
            subtitle="Latest student registrations."
            eyebrow="Recent activity"
            actionLabel="View all"
            actionHref="/dashboard/students"
            className="h-full"
          >
            {loading && !statistics ? (
              <LoadingState label="Loading recent students..." />
            ) : statistics?.recentStudents?.length > 0 ? (
              <div className="space-y-2.5">
                {statistics.recentStudents.map((student) => (
                  <div
                    key={student.studentId}
                    className="flex items-center gap-3.5 rounded-xl border border-[#EFECF9] bg-[#FBFAFF] px-3.5 py-3 transition hover:border-[#DDD8F1] hover:bg-white sm:gap-4 sm:px-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-semibold text-[#3730A3] ring-1 ring-inset ring-indigo-100">
                      {getInitial(student.name)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-semibold text-[#111827]">
                        {student.name || "Unnamed Student"}
                      </h4>

                      <p className="mt-1 break-words text-xs text-[#6B7280]">
                        {student.studentId || "N/A"}
                        {" · "}
                        {student.className || "Class N/A"}
                        {" - "}
                        {student.sectionName || "N/A"}
                      </p>
                    </div>

                    <div className="hidden shrink-0 items-center gap-1.5 text-xs text-gray-400 sm:flex">
                      <Clock size={13} />
                      {formatDate(student.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={UserPlus}
                title="No student registrations found"
                description="Recently added students will appear here."
              />
            )}
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard
            title="Today's Attendance"
            subtitle="Live attendance snapshot for today."
            eyebrow="Snapshot"
          >
            {loading && !statistics ? (
              <LoadingState label="Loading attendance..." />
            ) : (
              <div className="space-y-5">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                      Present rate
                    </p>
                    <p className="mt-1 text-3xl font-semibold tracking-tight text-[#111827]">
                      {attendancePercentage}%
                    </p>
                  </div>

                  <Badge className="bg-emerald-50 text-emerald-700">
                    {attendance.present ?? 0} present
                  </Badge>
                </div>

                <ProgressRow
                  label="Attendance rate"
                  value={attendancePercentage}
                />

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                      Present
                    </p>
                    <p className="mt-1 text-lg font-semibold text-emerald-800">
                      {attendance.present ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-red-100 bg-red-50/60 px-3.5 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-red-700">
                      Absent
                    </p>
                    <p className="mt-1 text-lg font-semibold text-red-800">
                      {attendance.absent ?? 0}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </SectionCard>

          <QuickActions
            subtitle="Frequently used actions."
            actions={[
              {
                label: "Add New Student",
                description: "Register a new student",
                href: "/dashboard/students/add",
                icon: UserPlus,
              },
              {
                label: "Manage Teachers",
                description: "View and update teaching staff",
                href: "/dashboard/teachers",
                icon: School,
              },
              {
                label: "Manage Notices",
                description: "Create and publish announcements",
                href: "/dashboard/notices",
                icon: Bell,
              },
              {
                label: "Manage Activities",
                description: "Create and manage school events",
                href: "/dashboard/activities",
                icon: CalendarDays,
              },
            ]}
          />
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;
