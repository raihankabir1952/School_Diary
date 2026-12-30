"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  School,
  GraduationCap,
  NotebookPen,
  ClipboardCheck,
  Briefcase,
  Clock,
  Activity,
  PencilLine,
  CalendarPlus,
  FileText,
  Loader2,
  AlertCircle,
  RefreshCw,
  BookOpen,
  CalendarDays,
  Trophy,
  Bell,
} from "lucide-react";
import {
  StatCard,
  SectionCard,
  QuickActions,
  ActivityFeed,
  ProgressRow,
  WeeklyBars,
  Badge,
  WelcomeSection,
} from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const ACTIVITY_CATEGORY_LABELS = {
  SPORTS: "Sports",
  CULTURAL: "Cultural",
  ACADEMIC: "Academic",
  OTHERS: "Others",
};

const joinList = (values) =>
  Array.isArray(values) && values.length > 0 ? values.join(", ") : "Not assigned";

const uniqueValues = (values) =>
  [...new Set(values.filter((value) => value && String(value).trim()))];

const requestJson = async (url) => {
  if (!API_URL) {
    throw new Error("API URL is not configured.");
  }

  const response = await fetch(url, {
    credentials: "include",
    cache: "no-store",
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error(`Server returned an invalid response (${response.status}).`);
  }

  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Request failed (${response.status}).`);
  }

  return result;
};

const formatDate = (date) => {
  if (!date) return "Not provided";

  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [year, month, day] = date.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    if (Number.isNaN(parsed.getTime())) return "Not provided";

    return parsed.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not provided";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (time) => {
  if (!time) return "—";

  const [hours, minutes] = String(time).split(":");
  const hour = Number(hours);

  if (Number.isNaN(hour)) return String(time);

  const period = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;

  return `${formattedHour}:${minutes || "00"} ${period}`;
};

const formatRelativeTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  const diff = Date.now() - date.getTime();

  if (diff < 0) return formatDate(date);

  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;

  return formatDate(date);
};

const getLocalDateString = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const getLastDays = (count) => {
  const days = [];
  const today = new Date();

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - offset
    );

    days.push({
      date: getLocalDateString(date),
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
    });
  }

  return days;
};

const toMinutes = (time) => {
  const [hours, minutes] = String(time || "").split(":").map(Number);

  if (!Number.isFinite(hours)) return 0;

  return hours * 60 + (Number.isFinite(minutes) ? minutes : 0);
};

const LoadingBlock = ({ label = "Loading..." }) => (
  <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-6">
    <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
    <p className="text-sm text-gray-500">{label}</p>
  </div>
);

const ErrorBlock = ({ message, onRetry }) => (
  <div className="flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600">
      <AlertCircle size={22} />
    </div>
    <p className="mt-3 max-w-md text-sm text-red-700">
      {message || "Something went wrong."}
    </p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
    >
      <RefreshCw size={15} />
      Try Again
    </button>
  </div>
);

const EmptyBlock = ({ icon: Icon, title, message, color = "bg-indigo-100 text-[#3730A3]" }) => (
  <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
    <div
      className={`flex h-12 w-12 items-center justify-center rounded-full ${color}`}
    >
      <Icon size={22} />
    </div>
    <h4 className="mt-4 text-sm font-semibold text-gray-800">{title}</h4>
    <p className="mt-1 max-w-xs text-sm leading-relaxed text-gray-500">{message}</p>
  </div>
);

const TeacherDashboardPage = () => {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Independent resource states
  const [diaries, setDiaries] = useState([]);
  const [diaryAssignments, setDiaryAssignments] = useState([]);
  const [diaryLoading, setDiaryLoading] = useState(true);
  const [diaryError, setDiaryError] = useState("");
  const [diaryKey, setDiaryKey] = useState(0);

  const [homework, setHomework] = useState([]);
  const [homeworkAssignments, setHomeworkAssignments] = useState([]);
  const [homeworkLoading, setHomeworkLoading] = useState(true);
  const [homeworkError, setHomeworkError] = useState("");
  const [homeworkKey, setHomeworkKey] = useState(0);

  const [routines, setRoutines] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [scheduleError, setScheduleError] = useState("");
  const [scheduleKey, setScheduleKey] = useState(0);

  const [attendanceAssignments, setAttendanceAssignments] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState([]);
  const [weeklyAttendance, setWeeklyAttendance] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceError, setAttendanceError] = useState("");
  const [attendanceKey, setAttendanceKey] = useState(0);

  const [notices, setNotices] = useState([]);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [noticesError, setNoticesError] = useState("");
  const [noticesKey, setNoticesKey] = useState(0);

  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState("");
  const [activitiesKey, setActivitiesKey] = useState(0);

  const [leaves, setLeaves] = useState([]);
  const [leavesLoading, setLeavesLoading] = useState(true);
  const [leavesError, setLeavesError] = useState("");
  const [leavesKey, setLeavesKey] = useState(0);

  const refreshAll = () => {
    setReloadKey((key) => key + 1);
    setDiaryKey((key) => key + 1);
    setHomeworkKey((key) => key + 1);
    setScheduleKey((key) => key + 1);
    setAttendanceKey((key) => key + 1);
    setNoticesKey((key) => key + 1);
    setActivitiesKey((key) => key + 1);
    setLeavesKey((key) => key + 1);
  };

  // Logged-in teacher's real profile
  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const result = await requestJson(`${API_URL}/api/teachers/my-profile`);

        if (cancelled) return;
        setTeacher(result.data || null);
      } catch (error) {
        if (cancelled) return;
        setTeacher(null);
        setLoadError(error.message || "Failed to load teacher profile.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Teacher diary entries and resolved assignments
  useEffect(() => {
    let cancelled = false;

    const loadDiaries = async () => {
      setDiaryLoading(true);
      setDiaryError("");

      try {
        const result = await requestJson(`${API_URL}/api/diary/my`);

        if (cancelled) return;
        setDiaries(Array.isArray(result.data) ? result.data : []);
        setDiaryAssignments(
          Array.isArray(result.assignments) ? result.assignments : []
        );
      } catch (error) {
        if (cancelled) return;
        setDiaries([]);
        setDiaryAssignments([]);
        setDiaryError(error.message || "Failed to load diary entries.");
      } finally {
        if (!cancelled) setDiaryLoading(false);
      }
    };

    loadDiaries();

    return () => {
      cancelled = true;
    };
  }, [diaryKey, reloadKey]);

  // Teacher homework and resolved assignments
  useEffect(() => {
    let cancelled = false;

    const loadHomework = async () => {
      setHomeworkLoading(true);
      setHomeworkError("");

      try {
        const result = await requestJson(`${API_URL}/api/homework/my`);

        if (cancelled) return;
        setHomework(Array.isArray(result.data) ? result.data : []);
        setHomeworkAssignments(
          Array.isArray(result.assignments) ? result.assignments : []
        );
      } catch (error) {
        if (cancelled) return;
        setHomework([]);
        setHomeworkAssignments([]);
        setHomeworkError(error.message || "Failed to load homework.");
      } finally {
        if (!cancelled) setHomeworkLoading(false);
      }
    };

    loadHomework();

    return () => {
      cancelled = true;
    };
  }, [homeworkKey, reloadKey]);

  // Teacher weekly routine
  useEffect(() => {
    let cancelled = false;

    const loadSchedule = async () => {
      setScheduleLoading(true);
      setScheduleError("");

      try {
        const result = await requestJson(`${API_URL}/api/routines/my-routine`);

        if (cancelled) return;
        setRoutines(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        if (cancelled) return;
        setRoutines([]);
        setScheduleError(error.message || "Failed to load your schedule.");
      } finally {
        if (!cancelled) setScheduleLoading(false);
      }
    };

    loadSchedule();

    return () => {
      cancelled = true;
    };
  }, [scheduleKey, reloadKey]);

  // Teacher attendance: today's per-class stats and last 5 recorded days
  useEffect(() => {
    let cancelled = false;

    const loadAttendance = async () => {
      setAttendanceLoading(true);
      setAttendanceError("");

      try {
        const assignmentResult = await requestJson(
          `${API_URL}/api/attendance/teacher/assignments`
        );
        const assignmentList = Array.isArray(assignmentResult.data?.assignments)
          ? assignmentResult.data.assignments
          : [];

        if (cancelled) return;

        setAttendanceAssignments(assignmentList);

        if (assignmentList.length === 0) {
          setTodayAttendance([]);
          setWeeklyAttendance([]);
          return;
        }

        const days = getLastDays(5);

        const dayResults = await Promise.all(
          days.map(async (day) => {
            const assignmentResults = await Promise.all(
              assignmentList.map(async (assignment) => {
                const params = new URLSearchParams({
                  classId: assignment.classId,
                  sectionId: assignment.sectionId,
                  date: day.date,
                });
                const result = await requestJson(
                  `${API_URL}/api/attendance/teacher?${params.toString()}`
                );
                return result.data || null;
              })
            );

            let totalRecorded = 0;
            let present = 0;

            for (const data of assignmentResults) {
              if (data?.submitted && data.summary) {
                totalRecorded += Number(data.summary.totalRecordedDays || 0);
                present += Number(data.summary.presentDays || 0);
              }
            }

            return {
              ...day,
              assignmentResults,
              totalRecorded,
              present,
            };
          })
        );

        if (cancelled) return;

        const today = dayResults[dayResults.length - 1];

        setTodayAttendance(
          assignmentList.map((assignment, index) => {
            const data = today.assignmentResults[index];

            return {
              ...assignment,
              submitted: Boolean(data?.submitted),
              summary: data?.summary || {
                totalRecordedDays: 0,
                presentDays: 0,
                absentDays: 0,
                attendancePercentage: 0,
              },
            };
          })
        );

        setWeeklyAttendance(
          dayResults
            .filter((day) => day.totalRecorded > 0)
            .map((day) => ({
              label: day.label,
              value: Number(
                ((day.present / day.totalRecorded) * 100).toFixed(1)
              ),
            }))
        );
      } catch (error) {
        if (cancelled) return;
        setAttendanceAssignments([]);
        setTodayAttendance([]);
        setWeeklyAttendance([]);
        setAttendanceError(error.message || "Failed to load attendance.");
      } finally {
        if (!cancelled) setAttendanceLoading(false);
      }
    };

    loadAttendance();

    return () => {
      cancelled = true;
    };
  }, [attendanceKey, reloadKey]);

  // Published notices
  useEffect(() => {
    let cancelled = false;

    const loadNotices = async () => {
      setNoticesLoading(true);
      setNoticesError("");

      try {
        const result = await requestJson(`${API_URL}/api/notices`);

        if (cancelled) return;
        setNotices(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        if (cancelled) return;
        setNotices([]);
        setNoticesError(error.message || "Failed to load notices.");
      } finally {
        if (!cancelled) setNoticesLoading(false);
      }
    };

    loadNotices();

    return () => {
      cancelled = true;
    };
  }, [noticesKey, reloadKey]);

  // Published upcoming activities
  useEffect(() => {
    let cancelled = false;

    const loadActivities = async () => {
      setActivitiesLoading(true);
      setActivitiesError("");

      try {
        const result = await requestJson(`${API_URL}/api/activities/published`);

        if (cancelled) return;
        setActivities(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        if (cancelled) return;
        setActivities([]);
        setActivitiesError(error.message || "Failed to load activities.");
      } finally {
        if (!cancelled) setActivitiesLoading(false);
      }
    };

    loadActivities();

    return () => {
      cancelled = true;
    };
  }, [activitiesKey, reloadKey]);

  // Teacher's own leave applications (for the recent activity feed)
  useEffect(() => {
    let cancelled = false;

    const loadLeaves = async () => {
      setLeavesLoading(true);
      setLeavesError("");

      try {
        const result = await requestJson(`${API_URL}/api/leaves/my`);

        if (cancelled) return;
        setLeaves(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        if (cancelled) return;
        setLeaves([]);
        setLeavesError(error.message || "Failed to load leave applications.");
      } finally {
        if (!cancelled) setLeavesLoading(false);
      }
    };

    loadLeaves();

    return () => {
      cancelled = true;
    };
  }, [leavesKey, reloadKey]);

  // Resolved teacher assignments (names + subjects) from real APIs
  const resolvedAssignments = useMemo(() => {
    if (diaryAssignments.length > 0) return diaryAssignments;
    if (homeworkAssignments.length > 0) return homeworkAssignments;
    return attendanceAssignments;
  }, [diaryAssignments, homeworkAssignments, attendanceAssignments]);

  const assignmentLookup = useMemo(() => {
    const map = new Map();

    for (const list of [
      attendanceAssignments,
      diaryAssignments,
      homeworkAssignments,
    ]) {
      for (const assignment of list) {
        const key = `${assignment.classId}::${assignment.sectionId}`;

        if (!map.has(key)) map.set(key, assignment);
      }
    }

    return map;
  }, [attendanceAssignments, diaryAssignments, homeworkAssignments]);

  const classNames = useMemo(() => {
    const resolved = uniqueValues(
      resolvedAssignments.map((item) => item.className)
    );

    return resolved.length > 0
      ? resolved
      : uniqueValues(teacher?.assignedClasses || []);
  }, [resolvedAssignments, teacher]);

  const sectionNames = useMemo(() => {
    const resolved = uniqueValues(
      resolvedAssignments.map((item) => item.sectionName)
    );

    return resolved.length > 0
      ? resolved
      : uniqueValues(teacher?.assignedSections || []);
  }, [resolvedAssignments, teacher]);

  const subjectNames = useMemo(() => {
    const resolved = uniqueValues(
      resolvedAssignments.flatMap((item) =>
        Array.isArray(item.subjects)
          ? item.subjects.map(
              (subject) => subject.subjectName || subject.name || subject.subjectId
            )
          : []
      )
    );

    return resolved.length > 0
      ? resolved
      : uniqueValues(teacher?.assignedSubjects || []);
  }, [resolvedAssignments, teacher]);

  const todayName = DAY_NAMES[new Date().getDay()];
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  const todaySchedule = useMemo(() => {
    const filtered = routines
      .filter(
        (routine) =>
          String(routine.day || "").toLowerCase() === todayName.toLowerCase()
      )
      .sort((a, b) =>
        String(a.startTime || "").localeCompare(String(b.startTime || ""))
      );

    const nextIndex = filtered.findIndex(
      (routine) => toMinutes(routine.endTime) > nowMinutes
    );

    return filtered.map((routine, index) => {
      const start = toMinutes(routine.startTime);
      const end = toMinutes(routine.endTime);
      let status = "Upcoming";

      if (nowMinutes >= end) {
        status = "Completed";
      } else if (index === nextIndex) {
        status = nowMinutes >= start ? "Ongoing" : "Next";
      }

      const lookup = assignmentLookup.get(
        `${routine.classId}::${routine.sectionId}`
      );

      return {
        ...routine,
        status,
        className: lookup?.className || routine.classId || "Unknown",
        sectionName: lookup?.sectionName || routine.sectionId || "",
      };
    });
  }, [routines, todayName, nowMinutes, assignmentLookup]);

  const latestNotices = useMemo(
    () =>
      [...notices]
        .sort((a, b) => {
          const importantCompare =
            Number(b.priority === "IMPORTANT") -
            Number(a.priority === "IMPORTANT");

          if (importantCompare !== 0) return importantCompare;

          return (
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          );
        })
        .slice(0, 3),
    [notices]
  );

  const todayString = getLocalDateString(new Date());

  const upcomingActivities = useMemo(
    () =>
      activities
        .filter((activity) => {
          const activityDate = String(activity.activityDate || "").slice(0, 10);

          return (
            (!activity.status || activity.status === "PUBLISHED") &&
            activityDate &&
            activityDate >= todayString
          );
        })
        .sort((a, b) => {
          const dateCompare = String(a.activityDate || "").localeCompare(
            String(b.activityDate || "")
          );

          if (dateCompare !== 0) return dateCompare;

          return String(a.startTime || "").localeCompare(
            String(b.startTime || "")
          );
        })
        .slice(0, 3),
    [activities, todayString]
  );

  const recentActivities = useMemo(() => {
    const items = [];

    for (const diary of diaries.slice(0, 4)) {
      const timestamp = new Date(
        diary.updatedAt || diary.createdAt || diary.date || 0
      );

      items.push({
        timestamp,
        title:
          diary.status === "PUBLISHED"
            ? "Diary entry published"
            : "Diary draft saved",
        description: `${diary.subjectName || "Diary"} — ${
          diary.title || "Untitled"
        } (${[diary.className, diary.sectionName]
          .filter(Boolean)
          .join(" · ")})`,
        time: formatRelativeTime(timestamp),
      });
    }

    for (const item of homework.slice(0, 4)) {
      const timestamp = new Date(item.createdAt || 0);

      items.push({
        timestamp,
        title: "Homework published",
        description: `${item.subjectName || "Homework"} — ${
          item.title || "Untitled"
        } (${[item.className, item.sectionName]
          .filter(Boolean)
          .join(" · ")})`,
        time: formatRelativeTime(timestamp),
      });
    }

    for (const leave of leaves.slice(0, 3)) {
      const timestamp = new Date(leave.createdAt || 0);

      items.push({
        timestamp,
        title: `Leave application ${String(
          leave.status || "PENDING"
        ).toLowerCase()}`,
        description: `${leave.leaveType || "Leave"} · ${formatDate(
          leave.startDate
        )} – ${formatDate(leave.endDate)}`,
        time: formatRelativeTime(timestamp),
      });
    }

    return items
      .filter((item) => !Number.isNaN(item.timestamp.getTime()))
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 4);
  }, [diaries, homework, leaves]);

  const recentActivitiesLoading =
    diaryLoading || homeworkLoading || leavesLoading;
  const recentActivitiesError =
    diaryError && homeworkError && leavesError
      ? diaryError || homeworkError || leavesError
      : "";

  const retryRecentActivities = () => {
    setDiaryKey((key) => key + 1);
    setHomeworkKey((key) => key + 1);
    setLeavesKey((key) => key + 1);
  };

  const firstName = teacher?.name?.trim().split(/\s+/)[0];

  const statistics = [
    {
      title: "Assigned Classes",
      value: String(classNames.length),
      sub: joinList(classNames),
      icon: School,
      color: "bg-indigo-100 text-[#3730A3]",
    },
    {
      title: "Assigned Sections",
      value: String(sectionNames.length),
      sub: joinList(sectionNames),
      icon: GraduationCap,
      color: "bg-sky-100 text-sky-600",
    },
    {
      title: "Assigned Subjects",
      value: String(subjectNames.length),
      sub: joinList(subjectNames),
      icon: NotebookPen,
      color: "bg-amber-100 text-amber-600",
    },
    {
      title: "Designation",
      value: teacher?.designation || "Not provided",
      sub: teacher?.qualification || "Qualification not provided",
      icon: Briefcase,
      color: "bg-emerald-100 text-emerald-600",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
        <p className="text-sm text-gray-500">Loading dashboard...</p>
      </div>
    );
  }

  if (loadError || !teacher) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertCircle size={24} />
          </div>
          <h2 className="mt-3 font-semibold text-red-700">
            Failed to load teacher dashboard
          </h2>
          <p className="mt-1 text-sm text-red-600">
            {loadError || "Teacher profile not available."}
          </p>
          <button
            type="button"
            onClick={refreshAll}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
          >
            <RefreshCw size={15} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <WelcomeSection
        title={firstName ? `Welcome back, ${firstName}!` : "Welcome back!"}
        subtitle="Here's what's happening in your classes today."
      >
        <div className="flex flex-wrap items-center gap-2">
          {teacher.designation && (
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700">
              <Briefcase size={16} />
              {teacher.designation}
            </span>
          )}
          {classNames.length > 0 && (
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
              <School size={16} />
              Class {joinList(classNames)}
            </span>
          )}
          {sectionNames.length > 0 && (
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
              <GraduationCap size={16} />
              Section {joinList(sectionNames)}
            </span>
          )}
          {subjectNames.length > 0 && (
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
              <NotebookPen size={16} />
              {joinList(subjectNames)}
            </span>
          )}
          <button
            type="button"
            onClick={refreshAll}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </WelcomeSection>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <SectionCard
          title="Today's Class Schedule"
          subtitle={`Your lessons for ${todayName}.`}
          actionLabel="View Schedule"
          actionHref="/teacher-dashboard/schedule"
          className="xl:col-span-2"
        >
          {scheduleLoading ? (
            <LoadingBlock label="Loading today's schedule..." />
          ) : scheduleError ? (
            <ErrorBlock
              message={scheduleError}
              onRetry={() => setScheduleKey((key) => key + 1)}
            />
          ) : todaySchedule.length === 0 ? (
            <EmptyBlock
              icon={CalendarDays}
              title="No classes scheduled today"
              message="Your routine for today will appear here once classes are scheduled."
            />
          ) : (
            <div className="space-y-4">
              {todaySchedule.map((lesson) => (
                <div
                  key={lesson.routineId}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3 sm:flex-nowrap"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#3730A3] shadow-sm">
                    <Clock size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {lesson.subjectName || "Subject"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatTime(lesson.startTime)} – {formatTime(lesson.endTime)} ·{" "}
                      {lesson.className}
                      {lesson.sectionName ? ` · ${lesson.sectionName}` : ""}
                    </p>
                  </div>
                  <Badge
                    className={
                      lesson.status === "Completed"
                        ? "bg-emerald-100 text-emerald-700"
                        : lesson.status === "Next" || lesson.status === "Ongoing"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-indigo-50 text-[#3730A3]"
                    }
                  >
                    {lesson.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Today's Attendance" subtitle="Present students by class.">
          {attendanceLoading ? (
            <LoadingBlock label="Loading attendance..." />
          ) : attendanceError ? (
            <ErrorBlock
              message={attendanceError}
              onRetry={() => setAttendanceKey((key) => key + 1)}
            />
          ) : todayAttendance.length === 0 ? (
            <EmptyBlock
              icon={ClipboardCheck}
              title="No assigned classes"
              message="Attendance statistics will appear once classes are assigned to you."
              color="bg-emerald-100 text-emerald-600"
            />
          ) : (
            <>
              <div className="space-y-5">
                {todayAttendance.map((item, index) => {
                  const barClasses = [
                    "bg-[#3730A3]",
                    "bg-[#38BDF8]",
                    "bg-[#F59E0B]",
                  ];
                  const label = [item.className, item.sectionName]
                    .filter(Boolean)
                    .join(" · ");

                  if (!item.submitted) {
                    return (
                      <div key={`${item.classId}-${item.sectionId}`}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-gray-600">
                            {label}
                          </span>
                          <Badge className="bg-gray-100 text-gray-500">
                            Not marked
                          </Badge>
                        </div>
                        <div className="mt-2 h-2.5 rounded-full bg-indigo-50" />
                      </div>
                    );
                  }

                  return (
                    <ProgressRow
                      key={`${item.classId}-${item.sectionId}`}
                      label={label}
                      value={Number(item.summary?.attendancePercentage || 0)}
                      barClass={barClasses[index % barClasses.length]}
                    />
                  );
                })}
              </div>

              <div className="mt-8">
                <p className="mb-4 text-sm font-semibold text-[#1F2937]">
                  This week
                </p>
                {weeklyAttendance.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-indigo-100 bg-[#F8F7FF] px-4 py-5 text-center text-sm text-gray-500">
                    No attendance has been recorded in the last 5 days.
                  </p>
                ) : (
                  <WeeklyBars data={weeklyAttendance} />
                )}
              </div>
            </>
          )}
        </SectionCard>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <SectionCard
          title="Recent Diary Entries"
          subtitle="Latest entries you created."
          actionLabel="View All"
          actionHref="/teacher-dashboard/diary"
          className="xl:col-span-2"
        >
          {diaryLoading ? (
            <LoadingBlock label="Loading diary entries..." />
          ) : diaryError ? (
            <ErrorBlock
              message={diaryError}
              onRetry={() => setDiaryKey((key) => key + 1)}
            />
          ) : diaries.length === 0 ? (
            <EmptyBlock
              icon={NotebookPen}
              title="No diary entries yet"
              message="Diary entries you publish will appear here."
              color="bg-amber-100 text-amber-600"
            />
          ) : (
            <div className="space-y-6">
              {diaries.slice(0, 3).map((entry) => {
                const isPublished = entry.status === "PUBLISHED";

                return (
                  <div key={entry.diaryId || entry._id} className="flex gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                      <FileText size={19} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold text-gray-800">
                          {entry.title || "Untitled Diary"}
                        </h4>
                        <Badge
                          className={
                            isPublished
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }
                        >
                          {isPublished ? "Published" : "Draft"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-gray-500">
                        {[
                          entry.subjectName,
                          [entry.className, entry.sectionName]
                            .filter(Boolean)
                            .join(" · "),
                        ]
                          .filter(Boolean)
                          .join(" — ")}
                        {entry.description ? ` · ${entry.description}` : ""}
                      </p>
                      <p className="mt-2 flex items-center gap-1 text-xs text-gray-400">
                        <Clock size={13} />
                        {formatDate(entry.date)} ·{" "}
                        {formatRelativeTime(entry.updatedAt || entry.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        <div className="space-y-6">
          <QuickActions
            actions={[
              {
                label: "Create Diary",
                description: "Write today's diary entry",
                href: "/teacher-dashboard/diary",
                icon: PencilLine,
              },
              {
                label: "Take Attendance",
                description: "Mark attendance for your class",
                href: "/teacher-dashboard/attendance",
                icon: ClipboardCheck,
              },
              {
                label: "Apply for Leave",
                description: "Submit a leave application",
                href: "/teacher-dashboard/leaves",
                icon: CalendarPlus,
              },
            ]}
          />
          <SectionCard title="Recent Activities" subtitle="Your latest actions.">
            {recentActivitiesLoading ? (
              <LoadingBlock label="Loading recent activities..." />
            ) : recentActivitiesError ? (
              <ErrorBlock
                message={recentActivitiesError}
                onRetry={retryRecentActivities}
              />
            ) : recentActivities.length === 0 ? (
              <EmptyBlock
                icon={Activity}
                title="No recent activity"
                message="Your diary, homework and leave activity will appear here."
              />
            ) : (
              <ActivityFeed items={recentActivities} icon={Activity} />
            )}
          </SectionCard>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <SectionCard
          title="Recent Homework"
          subtitle="Homework you published recently."
          actionLabel="View All"
          actionHref="/teacher-dashboard/homework"
          className="xl:col-span-2"
        >
          {homeworkLoading ? (
            <LoadingBlock label="Loading homework..." />
          ) : homeworkError ? (
            <ErrorBlock
              message={homeworkError}
              onRetry={() => setHomeworkKey((key) => key + 1)}
            />
          ) : homework.length === 0 ? (
            <EmptyBlock
              icon={BookOpen}
              title="No homework yet"
              message="Homework you publish will appear here."
              color="bg-sky-100 text-sky-600"
            />
          ) : (
            <div className="space-y-4">
              {homework.slice(0, 3).map((item) => (
                <div
                  key={item.homeworkId || item._id}
                  className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-gray-800">
                      {item.title || "Untitled Homework"}
                    </h4>
                    <Badge className="bg-sky-100 text-sky-700">
                      Due {formatDate(item.dueDate)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#3730A3]">
                    {[
                      item.subjectName,
                      [item.className, item.sectionName]
                        .filter(Boolean)
                        .join(" · "),
                    ]
                      .filter(Boolean)
                      .join(" — ")}
                  </p>
                  {item.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                      {item.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Notices"
          subtitle="Latest published school notices."
          actionLabel="View All"
          actionHref="/teacher-dashboard/notices"
        >
          {noticesLoading ? (
            <LoadingBlock label="Loading notices..." />
          ) : noticesError ? (
            <ErrorBlock
              message={noticesError}
              onRetry={() => setNoticesKey((key) => key + 1)}
            />
          ) : latestNotices.length === 0 ? (
            <EmptyBlock
              icon={Bell}
              title="No notices yet"
              message="Published school notices will appear here."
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
      </section>

      <SectionCard
        title="Upcoming Activities"
        subtitle="Published school activities and events."
      >
        {activitiesLoading ? (
          <LoadingBlock label="Loading activities..." />
        ) : activitiesError ? (
          <ErrorBlock
            message={activitiesError}
            onRetry={() => setActivitiesKey((key) => key + 1)}
          />
        ) : upcomingActivities.length === 0 ? (
          <EmptyBlock
            icon={Trophy}
            title="No upcoming activities"
            message="Published school activities will appear here once scheduled."
            color="bg-amber-100 text-amber-600"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                {activity.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                    {activity.description}
                  </p>
                )}
                <div className="mt-3 space-y-1.5 text-xs text-gray-500">
                  <p className="flex items-center gap-2">
                    <CalendarDays size={14} className="shrink-0 text-[#3730A3]" />
                    {formatDate(activity.activityDate)}
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock size={14} className="shrink-0 text-[#3730A3]" />
                    {formatTime(activity.startTime)}
                    {activity.endTime
                      ? ` – ${formatTime(activity.endTime)}`
                      : ""}
                  </p>
                  {activity.venue && (
                    <p className="flex items-center gap-2">
                      <School size={14} className="shrink-0 text-[#3730A3]" />
                      {activity.venue}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
};

export default TeacherDashboardPage;
