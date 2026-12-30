
"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Bell,
  BookOpen,
  CalendarDays,
  CalendarClock,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Hash,
  Loader2,
  MapPin,
  NotebookPen,
  Trophy,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard, WelcomeSection } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const DAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
];

const ACTIVITY_CATEGORY_LABELS = {
  SPORTS: "Sports",
  CULTURAL: "Cultural",
  ACADEMIC: "Academic",
  OTHERS: "Others",
};

// Format Date For Display
const formatDate = (date) => {
  if (!date) return "Not provided";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not provided";

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

// Format Time
const formatTime = (time) => {
  if (!time) return "";

  const [hours, minutes] = time.split(":");
  const date = new Date();

  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

// Local YYYY-MM-DD for comparing date-only activity dates.
const getTodayString = () => {
  const now = new Date();

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
};

const requestStudentRoutine = async () => {
  const response = await fetch(`${API_URL}/api/routines/my-routine`, {
    credentials: "include",
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to fetch class routine.");
  }

  return Array.isArray(result.data) ? result.data : [];
};

const requestStudentNotices = async () => {
  const response = await fetch(`${API_URL}/api/notices`, {
    credentials: "include",
    cache: "no-store",
  });
  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to fetch notices.");
  }

  return Array.isArray(result.data) ? result.data : [];
};

const requestUpcomingActivities = async () => {
  const response = await fetch(`${API_URL}/api/activities/published`, {
    credentials: "include",
    cache: "no-store",
  });
  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to fetch activities.");
  }

  return Array.isArray(result.data) ? result.data : [];
};

// Animation Wrapper
const MotionSection = ({
  reduceMotion,
  delay = 0,
  className = "",
  children,
}) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{
      duration: reduceMotion ? 0 : 0.45,
      delay: reduceMotion ? 0 : delay,
    }}
  >
    {children}
  </motion.div>
);

// Empty State
const EmptyState = ({ icon: Icon, color, title, message }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-indigo-200 bg-white/70 px-4 py-8 text-center">
    <div
      className={`flex h-12 w-12 items-center justify-center rounded-full ${color}`}
    >
      <Icon size={22} />
    </div>

    <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">
      {title}
    </h4>

    <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-gray-500">
      {message}
    </p>
  </div>
);

// Academic Information Field
const AcademicField = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
    <p className="flex items-center gap-2 text-xs font-medium text-gray-500">
      <Icon size={14} className="text-[#3730A3]" />
      {label}
    </p>

    <p className="mt-1.5 text-sm font-semibold text-[#1F2937]">
      {value || "Not provided"}
    </p>
  </div>
);

// Student Routine Section
const StudentRoutine = ({ routines, loading, error, onRetry }) => {
  const groupedRoutines = DAYS.map((day) => ({
    day,
    classes: routines.filter((routine) => routine.day === day),
  })).filter((item) => item.classes.length > 0);

  return (
    <SectionCard
      title="Class Routine"
      subtitle="Your weekly class schedule."
    >
      {loading ? (
        <div className="flex min-h-40 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 p-5 text-center">
          <AlertCircle size={22} className="text-red-500" />
          <p className="mt-2 text-sm text-red-600">{error}</p>

          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Try Again
          </button>
        </div>
      ) : routines.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          color="bg-indigo-100 text-[#3730A3]"
          title="No class routine available"
          message="Your weekly class schedule will appear here once it is published."
        />
      ) : (
        <div className="space-y-6">
          {groupedRoutines.map(({ day, classes }) => (
            <div key={day}>
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-[#3730A3]">
                  <CalendarDays size={16} />
                </div>

                <h3 className="text-sm font-bold text-gray-800">
                  {day}
                </h3>

                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-[#3730A3]">
                  {classes.length} {classes.length === 1 ? "Class" : "Classes"}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {classes.map((routine) => (
                  <div
                    key={routine.routineId}
                    className="rounded-xl border border-indigo-100 bg-[#F8F7FF] p-4 transition hover:border-indigo-200"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-[#3730A3]">
                        <BookOpen size={19} />
                      </div>

                      <div className="min-w-0">
                        <h4 className="font-semibold text-gray-800">
                          {routine.subjectName || "Unknown Subject"}
                        </h4>

                        <p className="mt-1 text-xs text-gray-500">
                          {routine.routineId}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-indigo-100 pt-3 text-sm text-gray-600">
                      <Clock size={15} className="text-[#3730A3]" />

                      <span className="font-medium">
                        {formatTime(routine.startTime)}
                      </span>

                      <span className="text-gray-400">to</span>

                      <span className="font-medium">
                        {formatTime(routine.endTime)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
};

const StudentDashboardPage = () => {
  const reduceMotion = useReducedMotion();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  // Routine States
  const [routines, setRoutines] = useState([]);
  const [routineLoading, setRoutineLoading] = useState(true);
  const [routineError, setRoutineError] = useState("");

  // Notices States
  const [notices, setNotices] = useState([]);
  const [noticeLoading, setNoticeLoading] = useState(true);
  const [noticeError, setNoticeError] = useState("");

  // Upcoming Activities States
  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState("");

  // Fetch Student Profile
  useEffect(() => {
    let cancelled = false;

    const fetchStudentProfile = async () => {
      try {
        const response = await fetch(`${API_URL}/api/students/my-profile`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Failed to fetch student profile."
          );
        }

        if (!cancelled) setStudent(result.data);
      } catch (error) {
        if (!cancelled) toast.error(error.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchStudentProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  // Retry Student Routine
  const fetchStudentRoutine = async () => {
    setRoutineLoading(true);
    setRoutineError("");

    try {
      setRoutines(await requestStudentRoutine());
    } catch (error) {
      setRoutineError(error.message || "Failed to fetch class routine.");
    } finally {
      setRoutineLoading(false);
    }
  };

  // Retry Published Notices
  const fetchStudentNotices = async () => {
    setNoticeLoading(true);
    setNoticeError("");

    try {
      setNotices(await requestStudentNotices());
    } catch (error) {
      setNoticeError(error.message || "Failed to fetch notices.");
    } finally {
      setNoticeLoading(false);
    }
  };

  // Retry Published Upcoming Activities
  const fetchUpcomingActivities = async () => {
    setActivityLoading(true);
    setActivityError("");

    try {
      setActivities(await requestUpcomingActivities());
    } catch (error) {
      setActivityError(error.message || "Failed to fetch activities.");
    } finally {
      setActivityLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadRoutine = async () => {
      try {
        const data = await requestStudentRoutine();
        if (!cancelled) setRoutines(data);
      } catch (error) {
        if (!cancelled) {
          setRoutineError(error.message || "Failed to fetch class routine.");
        }
      } finally {
        if (!cancelled) setRoutineLoading(false);
      }
    };

    const loadNotices = async () => {
      try {
        const data = await requestStudentNotices();
        if (!cancelled) setNotices(data);
      } catch (error) {
        if (!cancelled) {
          setNoticeError(error.message || "Failed to fetch notices.");
        }
      } finally {
        if (!cancelled) setNoticeLoading(false);
      }
    };

    const loadActivities = async () => {
      try {
        const data = await requestUpcomingActivities();
        if (!cancelled) setActivities(data);
      } catch (error) {
        if (!cancelled) {
          setActivityError(error.message || "Failed to fetch activities.");
        }
      } finally {
        if (!cancelled) setActivityLoading(false);
      }
    };

    loadRoutine();
    loadNotices();
    loadActivities();

    return () => {
      cancelled = true;
    };
  }, []);

  // Loading State
  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
      </div>
    );
  }

  // Error State
  if (!student) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3]">
          <User className="h-7 w-7" />
        </div>

        <h2 className="text-xl font-semibold text-gray-800">
          Profile Not Available
        </h2>

        <p className="text-sm text-gray-500">
          Please login with your student account.
        </p>
      </div>
    );
  }

  const firstName = student.name?.trim().split(/\s+/)[0];

  const classAndSection = [student.className, student.sectionName]
    .filter(Boolean)
    .join(" · ");

  const academicFields = [
    { icon: Hash, label: "Student ID", value: student.studentId },
    { icon: GraduationCap, label: "Class", value: student.className },
    { icon: BookOpen, label: "Section", value: student.sectionName },
    { icon: Hash, label: "Roll Number", value: student.rollNumber },
    { icon: CalendarDays, label: "Academic Year", value: student.academicYear },
    {
      icon: CalendarDays,
      label: "Admission Date",
      value: formatDate(student.admissionDate),
    },
  ];

  const today = getTodayString();

  const latestNotices = [...notices]
    .sort((a, b) => {
      const importantCompare =
        Number(b.priority === "IMPORTANT") - Number(a.priority === "IMPORTANT");

      if (importantCompare !== 0) return importantCompare;

      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();

      return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
    })
    .slice(0, 3);

  const upcomingActivities = activities
    .filter((activity) => {
      const activityDate = String(activity.activityDate || "");

      return (
        (!activity.status || activity.status === "PUBLISHED") &&
        activityDate &&
        activityDate >= today
      );
    })
    .sort((a, b) => {
      const dateCompare = String(a.activityDate || "").localeCompare(
        String(b.activityDate || "")
      );

      if (dateCompare !== 0) return dateCompare;

      return String(a.startTime || "").localeCompare(String(b.startTime || ""));
    })
    .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <MotionSection reduceMotion={reduceMotion} delay={0}>
        <WelcomeSection
          title={firstName ? `Welcome back, ${firstName}!` : "Welcome back!"}
          subtitle="Here's your school day at a glance."
        >
          <div className="flex flex-wrap gap-2">
            {classAndSection && (
              <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
                <BookOpen size={16} />
                {classAndSection}
              </span>
            )}

            {student.rollNumber && (
              <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
                <Hash size={16} />
                Roll {student.rollNumber}
              </span>
            )}

            {student.academicYear && (
              <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
                <CalendarDays size={16} />
                Academic Year {student.academicYear}
              </span>
            )}
          </div>
        </WelcomeSection>
      </MotionSection>

      {/* Academic Information and Attendance */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <MotionSection
          reduceMotion={reduceMotion}
          delay={0.1}
          className="h-full xl:col-span-2"
        >
          <SectionCard
            title="Academic Information"
            subtitle="Your admission and academic details."
            className="h-full"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {academicFields.map((field) => (
                <AcademicField key={field.label} {...field} />
              ))}

              <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
                <p className="flex items-center gap-2 text-xs font-medium text-gray-500">
                  <GraduationCap size={14} className="text-[#3730A3]" />
                  Account Status
                </p>

                <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[#1F2937]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      student.accountStatus === "ACTIVE"
                        ? "bg-emerald-500"
                        : "bg-red-500"
                    }`}
                  />

                  {student.accountStatus || "Not provided"}
                </p>
              </div>
            </div>
          </SectionCard>
        </MotionSection>

        <MotionSection
          reduceMotion={reduceMotion}
          delay={0.18}
          className="h-full"
        >
          <SectionCard
            title="Attendance"
            subtitle="Your attendance record."
            className="h-full"
          >
            <EmptyState
              icon={ClipboardCheck}
              color="bg-emerald-100 text-emerald-600"
              title="No attendance records yet"
              message="Your attendance records will appear here once attendance is available."
            />
          </SectionCard>
        </MotionSection>
      </section>

      {/* Class Routine */}
      <MotionSection reduceMotion={reduceMotion} delay={0.24}>
        <StudentRoutine
          routines={routines}
          loading={routineLoading}
          error={routineError}
          onRetry={fetchStudentRoutine}
        />
      </MotionSection>

      {/* Diary Entries and Notices */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <MotionSection
          reduceMotion={reduceMotion}
          delay={0.3}
          className="h-full xl:col-span-2"
        >
          <SectionCard
            title="Recent Diary Entries"
            subtitle="Latest updates from your teachers."
            className="h-full"
          >
            <EmptyState
              icon={NotebookPen}
              color="bg-sky-100 text-sky-600"
              title="No diary entries yet"
              message="Recent diary entries from your teachers will appear here once they are published."
            />
          </SectionCard>
        </MotionSection>

        <MotionSection
          reduceMotion={reduceMotion}
          delay={0.36}
          className="h-full"
        >
          <SectionCard
            title="Notices"
            subtitle="Latest school notices."
            className="h-full"
            actionLabel="View All"
            actionHref="/student-dashboard/notices"
          >
            {noticeLoading ? (
              <div className="flex min-h-40 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
              </div>
            ) : noticeError ? (
              <div className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 p-5 text-center">
                <AlertCircle size={22} className="text-red-500" />
                <p className="mt-2 text-sm text-red-600">{noticeError}</p>
                <button
                  type="button"
                  onClick={fetchStudentNotices}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Try Again
                </button>
              </div>
            ) : latestNotices.length === 0 ? (
              <EmptyState
                icon={Bell}
                color="bg-indigo-100 text-[#3730A3]"
                title="No notices yet"
                message="School notices will appear here once they are published."
              />
            ) : (
              <div className="space-y-3">
                {latestNotices.map((notice, index) => {
                  const isImportant = notice.priority === "IMPORTANT";

                  return (
                    <div
                      key={notice.noticeId || notice._id || index}
                      className={`rounded-xl border p-4 ${
                        isImportant
                          ? "border-amber-200 bg-amber-50"
                          : "border-indigo-100 bg-[#F8F7FF]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isImportant
                              ? "bg-amber-100 text-amber-800"
                              : "bg-indigo-100 text-[#3730A3]"
                          }`}
                        >
                          {isImportant ? "Important" : "Normal"}
                        </span>
                        <span className="text-[11px] font-medium text-gray-500">
                          {notice.category || "GENERAL"}
                        </span>
                      </div>

                      <h4 className="mt-2 text-sm font-semibold text-gray-800">
                        {notice.title || "Untitled Notice"}
                      </h4>

                      <p className="mt-1 line-clamp-2 text-sm leading-5 text-gray-500">
                        {notice.description || "No description available."}
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        Expires: {formatDate(notice.expiryDate)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </MotionSection>
      </section>

      {/* Upcoming Activities */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <MotionSection
          reduceMotion={reduceMotion}
          delay={0.42}
          className="h-full xl:col-span-2"
        >
          <SectionCard
            title="Upcoming Activities"
            subtitle="What's coming up at school."
            className="h-full"
            actionLabel="View All"
            actionHref="/student-dashboard/activities"
          >
            {activityLoading ? (
              <div className="flex min-h-40 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
              </div>
            ) : activityError ? (
              <div className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 p-5 text-center">
                <AlertCircle size={22} className="text-red-500" />
                <p className="mt-2 text-sm text-red-600">{activityError}</p>
                <button
                  type="button"
                  onClick={fetchUpcomingActivities}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Try Again
                </button>
              </div>
            ) : upcomingActivities.length === 0 ? (
              <EmptyState
                icon={Trophy}
                color="bg-amber-100 text-amber-600"
                title="No upcoming activities yet"
                message="School activities and events will appear here once they are scheduled."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {upcomingActivities.map((activity, index) => (
                  <div
                    key={activity._id || `${activity.title}-${index}`}
                    className="rounded-xl border border-indigo-100 bg-[#F8F7FF] p-4"
                  >
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#3730A3]">
                      {ACTIVITY_CATEGORY_LABELS[activity.category] ||
                        activity.category ||
                        "Activity"}
                    </span>

                    <h4 className="mt-2 text-sm font-semibold text-gray-800">
                      {activity.title || "Untitled Activity"}
                    </h4>

                    <div className="mt-3 space-y-1.5 text-xs text-gray-500">
                      <p className="flex items-center gap-2">
                        <CalendarDays size={14} className="shrink-0 text-[#3730A3]" />
                        {formatDate(activity.activityDate)}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock size={14} className="shrink-0 text-[#3730A3]" />
                        {formatTime(activity.startTime)}
                        {activity.endTime ? ` - ${formatTime(activity.endTime)}` : ""}
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-[#3730A3]" />
                        {activity.venue || "Venue not specified"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </MotionSection>
      </section>
    </div>
  );
};

export default StudentDashboardPage;
