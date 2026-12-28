"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Loader2,
  Lock,
  Pencil,
  RefreshCw,
  Save,
  School,
  Send,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const inputClassName =
  "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName = "mb-2 block text-sm font-medium text-gray-700";

const statusStyles = {
  PRESENT: "bg-emerald-100 text-emerald-700",
  ABSENT: "bg-red-100 text-red-700",
};

const readResponse = async (response) => {
  const text = await response.text();

  let result;

  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `Server returned an invalid response (${response.status}). Check the API server and route configuration.`
    );
  }

  if (!response.ok || !result.success) {
    const error = new Error(
      result.message || `Request failed (${response.status}).`
    );
    error.status = response.status;
    throw error;
  }

  return result;
};

const getTodayInputValue = () => {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
};

const formatDateValue = (value) => {
  if (!value) return "—";

  const text = String(value);

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [year, month, day] = text.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (Number.isNaN(date.getTime())) return text || "—";

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "—";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatPercentage = (value) => `${Number(value || 0).toFixed(2)}%`;

const formatActor = (name, id) => {
  const displayName = String(name || "").trim();
  const displayId = String(id || "").trim();

  if (displayName && displayId) return `${displayName} (${displayId})`;
  return displayName || displayId || "—";
};

const getInitials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?";

const computeSummary = (records = []) => {
  let presentDays = 0;
  let absentDays = 0;

  for (const record of records) {
    if (record.status === "PRESENT") presentDays += 1;
    else if (record.status === "ABSENT") absentDays += 1;
  }

  const totalRecordedDays = records.length;

  return {
    totalRecordedDays,
    presentDays,
    absentDays,
    attendancePercentage:
      totalRecordedDays > 0
        ? Number(((presentDays / totalRecordedDays) * 100).toFixed(2))
        : 0,
  };
};

export default function TeacherAttendancePage() {
  const [teacherId, setTeacherId] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [assignments, setAssignments] = useState([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [assignmentsError, setAssignmentsError] = useState("");
  const [assignmentsReloadKey, setAssignmentsReloadKey] = useState(0);

  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [date, setDate] = useState(getTodayInputValue);

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [marks, setMarks] = useState({});
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");
  const [attendanceReloadKey, setAttendanceReloadKey] = useState(0);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editStatus, setEditStatus] = useState("");
  const [updating, setUpdating] = useState(false);

  // Load assigned class/section options from the backend.
  useEffect(() => {
    let cancelled = false;

    const loadAssignments = async () => {
      try {
        setAssignmentsLoading(true);
        setAssignmentsError("");

        const response = await fetch(
          `${API_URL}/api/attendance/teacher/assignments`,
          { credentials: "include", cache: "no-store" }
        );
        const result = await readResponse(response);

        if (cancelled) return;

        const data = result.data || {};
        const loadedAssignments = Array.isArray(data.assignments)
          ? data.assignments
          : [];
        const firstAssignment = loadedAssignments[0] || null;

        setTeacherId(data.teacherId || "");
        setTeacherName(data.teacherName || "");
        setAssignments(loadedAssignments);
        setClassId(firstAssignment?.classId || "");
        setSectionId(firstAssignment?.sectionId || "");
      } catch (error) {
        if (cancelled) return;
        setAssignmentsError(
          error.message || "Failed to load assigned classes."
        );
        setAssignments([]);
        setTeacherId("");
        setTeacherName("");
        setClassId("");
        setSectionId("");
      } finally {
        if (!cancelled) setAssignmentsLoading(false);
      }
    };

    loadAssignments();

    return () => {
      cancelled = true;
    };
  }, [assignmentsReloadKey]);

  // Load active students and existing attendance for the selected selection.
  useEffect(() => {
    if (!classId || !sectionId || !date) return undefined;

    let cancelled = false;

    const loadAttendance = async () => {
      try {
        setLoadingAttendance(true);
        setAttendanceError("");

        const studentParams = new URLSearchParams({ classId, sectionId });
        const attendanceParams = new URLSearchParams({
          classId,
          sectionId,
          date,
        });

        const [studentsResponse, attendanceResponse] = await Promise.all([
          fetch(
            `${API_URL}/api/attendance/teacher/students?${studentParams.toString()}`,
            { credentials: "include", cache: "no-store" }
          ),
          fetch(
            `${API_URL}/api/attendance/teacher?${attendanceParams.toString()}`,
            { credentials: "include", cache: "no-store" }
          ),
        ]);

        const [studentsResult, attendanceResult] = await Promise.all([
          readResponse(studentsResponse),
          readResponse(attendanceResponse),
        ]);

        if (cancelled) return;

        const studentData = studentsResult.data || {};
        const loadedStudents = Array.isArray(studentData.students)
          ? studentData.students
          : [];
        const attendanceData = attendanceResult.data || null;
        const existingRecords = Array.isArray(attendanceData?.records)
          ? attendanceData.records
          : [];
        const existingStatusByStudent = new Map(
          existingRecords.map((record) => [record.studentId, record.status])
        );

        const nextMarks = {};

        for (const student of loadedStudents) {
          nextMarks[student.studentId] =
            existingStatusByStudent.get(student.studentId) === "ABSENT"
              ? "ABSENT"
              : "PRESENT";
        }

        setStudents(loadedStudents);
        setAttendance(
          attendanceData
            ? {
                ...attendanceData,
                submitted: Boolean(attendanceData.submitted),
                records: existingRecords,
              }
            : null
        );
        setMarks(nextMarks);
      } catch (error) {
        if (cancelled) return;
        setAttendanceError(
          error.message || "Failed to load attendance data."
        );
        setStudents([]);
        setAttendance(null);
        setMarks({});
      } finally {
        if (!cancelled) setLoadingAttendance(false);
      }
    };

    loadAttendance();

    return () => {
      cancelled = true;
    };
  }, [classId, sectionId, date, attendanceReloadKey]);

  const uniqueClasses = useMemo(() => {
    const map = new Map();

    for (const item of assignments) {
      if (item?.classId && !map.has(item.classId)) {
        map.set(item.classId, {
          classId: item.classId,
          className: item.className || item.classId,
        });
      }
    }

    return Array.from(map.values());
  }, [assignments]);

  const sectionsForClass = useMemo(() => {
    const seen = new Set();
    const result = [];

    for (const item of assignments) {
      if (
        item?.classId !== classId ||
        !item?.sectionId ||
        seen.has(item.sectionId)
      ) {
        continue;
      }

      seen.add(item.sectionId);
      result.push({
        classId: item.classId,
        sectionId: item.sectionId,
        sectionName: item.sectionName || item.sectionId,
      });
    }

    return result;
  }, [assignments, classId]);

  const selectedClass =
    uniqueClasses.find((item) => item.classId === classId) || null;
  const selectedSection =
    sectionsForClass.find((item) => item.sectionId === sectionId) || null;
  const firstAttendanceRecord =
    Array.isArray(attendance?.records) && attendance.records.length > 0
      ? attendance.records[0]
      : null;

  const selectedClassName =
    selectedClass?.className ||
    attendance?.className ||
    firstAttendanceRecord?.className ||
    classId ||
    "—";
  const selectedSectionName =
    selectedSection?.sectionName ||
    attendance?.sectionName ||
    firstAttendanceRecord?.sectionName ||
    sectionId ||
    "—";

  const hasSelection = Boolean(classId && sectionId && date);

  const activeSummary = useMemo(() => {
    let presentDays = 0;
    let absentDays = 0;
    let unmarked = 0;

    for (const student of students) {
      const status = marks[student.studentId];

      if (status === "PRESENT") presentDays += 1;
      else if (status === "ABSENT") absentDays += 1;
      else unmarked += 1;
    }

    const totalRecordedDays = students.length;

    return {
      totalRecordedDays,
      presentDays,
      absentDays,
      unmarked,
      attendancePercentage:
        totalRecordedDays > 0
          ? Number(((presentDays / totalRecordedDays) * 100).toFixed(2))
          : 0,
    };
  }, [students, marks]);

  const submittedSummary = useMemo(() => {
    if (!attendance?.submitted) return null;

    const summary = attendance.summary || {};
    const records = Array.isArray(attendance.records)
      ? attendance.records
      : [];
    const fallback = computeSummary(records);

    return {
      totalRecordedDays:
        summary.totalRecordedDays ?? fallback.totalRecordedDays,
      presentDays: summary.presentDays ?? fallback.presentDays,
      absentDays: summary.absentDays ?? fallback.absentDays,
      attendancePercentage:
        summary.attendancePercentage ?? fallback.attendancePercentage,
    };
  }, [attendance]);

  const displayedSummary = attendance?.submitted
    ? submittedSummary
    : activeSummary;

  const summaryStats = [
    {
      label: attendance?.submitted ? "Total Records" : "Total Students",
      value: displayedSummary?.totalRecordedDays ?? 0,
      icon: Users,
      bg: "bg-indigo-50",
      color: "text-[#3730A3]",
    },
    {
      label: "Present",
      value: displayedSummary?.presentDays ?? 0,
      icon: CheckCircle2,
      bg: "bg-emerald-50",
      color: "text-emerald-700",
    },
    {
      label: "Absent",
      value: displayedSummary?.absentDays ?? 0,
      icon: XCircle,
      bg: "bg-red-50",
      color: "text-red-700",
    },
    {
      label: "Attendance Rate",
      value: formatPercentage(displayedSummary?.attendancePercentage),
      icon: CalendarDays,
      bg: "bg-sky-50",
      color: "text-sky-700",
    },
  ];

  const handleClassChange = (event) => {
    const nextClassId = event.target.value;
    const nextAssignment = assignments.find(
      (item) => item.classId === nextClassId
    );
    const nextSectionId = nextAssignment?.sectionId || "";

    setClassId(nextClassId);
    setSectionId(nextSectionId);
    setAttendanceError("");

    if (nextClassId && nextSectionId && date) {
      setLoadingAttendance(true);
    } else {
      setStudents([]);
      setAttendance(null);
      setMarks({});
      setLoadingAttendance(false);
    }
  };

  const handleSectionChange = (event) => {
    const nextSectionId = event.target.value;

    setSectionId(nextSectionId);
    setAttendanceError("");

    if (classId && nextSectionId && date) {
      setLoadingAttendance(true);
    } else {
      setStudents([]);
      setAttendance(null);
      setMarks({});
      setLoadingAttendance(false);
    }
  };

  const handleDateChange = (event) => {
    const value = event.target.value;

    setDate(value);
    setAttendanceError("");

    if (classId && sectionId && value) {
      setLoadingAttendance(true);
    } else {
      setStudents([]);
      setAttendance(null);
      setMarks({});
      setLoadingAttendance(false);
    }
  };

  const setStudentStatus = (studentId, status) => {
    setMarks((previous) => ({ ...previous, [studentId]: status }));
  };

  const markAll = (status) => {
    const nextMarks = {};

    for (const student of students) {
      nextMarks[student.studentId] = status;
    }

    setMarks(nextMarks);
  };

  const handleRefreshAll = () => {
    if (
      assignmentsError ||
      (assignments.length === 0 && !assignmentsLoading)
    ) {
      setAssignmentsError("");
      setAssignmentsLoading(true);
      setAssignmentsReloadKey((key) => key + 1);
    }

    if (classId && sectionId && date) {
      setAttendanceError("");
      setLoadingAttendance(true);
      setAttendanceReloadKey((key) => key + 1);
    }
  };

  const handleAssignmentsRetry = () => {
    setAssignmentsError("");
    setAssignmentsLoading(true);
    setAssignmentsReloadKey((key) => key + 1);
  };

  const handleAttendanceRetry = () => {
    setAttendanceError("");
    setLoadingAttendance(true);
    setAttendanceReloadKey((key) => key + 1);
  };

  const validateForSubmission = () => {
    if (!classId || !sectionId || !date) {
      toast.error("Please select class, section and date.");
      return false;
    }

    if (attendance?.submitted) {
      toast.error(
        "Attendance for this class, section and date has already been submitted."
      );
      return false;
    }

    if (students.length === 0) {
      toast.error(
        "No active students found for the selected class and section."
      );
      return false;
    }

    const uniqueStudentIds = new Set(
      students.map((student) => student.studentId)
    );

    if (uniqueStudentIds.size !== students.length) {
      toast.error(
        "Student list contains duplicates. Please refresh and try again."
      );
      return false;
    }

    const hasInvalidStatus = students.some((student) => {
      const status = marks[student.studentId];
      return status !== "PRESENT" && status !== "ABSENT";
    });

    if (hasInvalidStatus) {
      toast.error(
        "Mark every active student as PRESENT or ABSENT before submitting."
      );
      return false;
    }

    return true;
  };

  const openConfirm = () => {
    if (validateForSubmission()) setConfirmOpen(true);
  };

  const closeConfirm = () => {
    if (submitting) return;
    setConfirmOpen(false);
  };

  const handleSubmit = async () => {
    if (submitting) return;

    if (!validateForSubmission()) {
      setConfirmOpen(false);
      return;
    }

    const recordsPayload = students.map((student) => ({
      studentId: student.studentId,
      status: marks[student.studentId],
    }));

    if (recordsPayload.length === 0) {
      toast.error(
        "No active students found for the selected class and section."
      );
      setConfirmOpen(false);
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(`${API_URL}/api/attendance`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          classId,
          sectionId,
          date,
          records: recordsPayload,
        }),
      });
      const result = await readResponse(response);
      const data = result.data || {};
      const returnedRecords = Array.isArray(data.records)
        ? data.records
        : [];

      setAttendance({
        classId: data.classId || classId,
        className: data.className || selectedClassName,
        sectionId: data.sectionId || sectionId,
        sectionName: data.sectionName || selectedSectionName,
        date: data.date || date,
        submitted: true,
        totalRecordedDays: data.totalRecordedDays ?? returnedRecords.length,
        summary: data.summary || computeSummary(returnedRecords),
        records: returnedRecords,
      });
      setConfirmOpen(false);
      toast.success(result.message || "Attendance submitted successfully.");
    } catch (error) {
      toast.error(error.message || "Failed to submit attendance.");

      if (error.status === 409) {
        setConfirmOpen(false);
        setAttendanceError("");
        setLoadingAttendance(true);
        setAttendanceReloadKey((key) => key + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (record) => {
    if (record.markedBy !== teacherId) {
      toast.error("You can only edit attendance records that you marked.");
      return;
    }

    setEditTarget(record);
    setEditStatus(record.status === "ABSENT" ? "ABSENT" : "PRESENT");
  };

  const closeEdit = () => {
    if (updating) return;
    setEditTarget(null);
    setEditStatus("");
  };

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!editTarget || updating) return;

    if (editStatus !== "PRESENT" && editStatus !== "ABSENT") {
      toast.error("Please select PRESENT or ABSENT.");
      return;
    }

    if (editStatus === editTarget.status) {
      toast.error("Please select a different attendance status.");
      return;
    }

    try {
      setUpdating(true);

      const response = await fetch(
        `${API_URL}/api/attendance/${encodeURIComponent(
          editTarget.attendanceId
        )}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: editStatus }),
        }
      );
      const result = await readResponse(response);
      const updatedRecord = {
        ...editTarget,
        ...(result.data && typeof result.data === "object"
          ? result.data
          : {}),
        status: result.data?.status || editStatus,
      };

      setAttendance((previous) => {
        if (!previous) return previous;

        const previousRecords = Array.isArray(previous.records)
          ? previous.records
          : [];
        const nextRecords = previousRecords.map((record) =>
          record.attendanceId === editTarget.attendanceId ||
          (record.studentId === editTarget.studentId &&
            record.date === editTarget.date)
            ? { ...record, ...updatedRecord }
            : record
        );

        return {
          ...previous,
          records: nextRecords,
          summary: computeSummary(nextRecords),
        };
      });
      setMarks((previous) => ({
        ...previous,
        [editTarget.studentId]: updatedRecord.status,
      }));
      toast.success(result.message || "Attendance updated successfully.");
      setEditTarget(null);
      setEditStatus("");
    } catch (error) {
      toast.error(error.message || "Failed to update attendance.");
    } finally {
      setUpdating(false);
    }
  };

  const submittedRecords = Array.isArray(attendance?.records)
    ? attendance.records
    : [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
            <ClipboardCheck size={24} />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
              Attendance
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
              Mark daily attendance for your assigned classes and update the
              records you submitted.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefreshAll}
          disabled={assignmentsLoading || loadingAttendance}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={
              assignmentsLoading || loadingAttendance ? "animate-spin" : ""
            }
          />
          Refresh
        </button>
      </div>

      {assignmentsLoading ? (
        <SectionCard
          title="My Assigned Classes"
          subtitle="Loading your teaching assignments..."
        >
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-8">
            <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
            <p className="text-sm text-gray-500">Loading assigned classes...</p>
          </div>
        </SectionCard>
      ) : assignmentsError ? (
        <SectionCard
          title="My Assigned Classes"
          subtitle="Unable to load your teaching assignments."
        >
          <div className="flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertCircle size={22} />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-red-700">
              Failed to load assigned classes
            </h4>
            <p className="mt-1 max-w-md text-sm text-red-600">
              {assignmentsError}
            </p>
            <button
              type="button"
              onClick={handleAssignmentsRetry}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        </SectionCard>
      ) : assignments.length === 0 ? (
        <SectionCard
          title="My Assigned Classes"
          subtitle="No class or section assignments were found for your profile."
        >
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
              <School size={22} />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-gray-800">
              No Assigned Classes Found
            </h4>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
              Please contact the administrator to assign your classes and
              sections before marking attendance.
            </p>
          </div>
        </SectionCard>
      ) : (
        <>
          {/* Selectors */}
          <SectionCard
            title="Select Class, Section & Date"
            subtitle={
              teacherName
                ? `Signed in as ${teacherName}${
                    teacherId ? ` (${teacherId})` : ""
                  }`
                : "Choose an assigned class and section, then pick a date."
            }
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="attendance-class"
                  className={labelClassName}
                >
                  Class
                </label>
                <select
                  id="attendance-class"
                  value={classId}
                  onChange={handleClassChange}
                  className={inputClassName}
                >
                  {uniqueClasses.length === 0 && (
                    <option value="">No classes available</option>
                  )}
                  {uniqueClasses.map((item) => (
                    <option key={item.classId} value={item.classId}>
                      {item.className}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="attendance-section"
                  className={labelClassName}
                >
                  Section
                </label>
                <select
                  id="attendance-section"
                  value={sectionId}
                  onChange={handleSectionChange}
                  disabled={!classId || sectionsForClass.length === 0}
                  className={inputClassName}
                >
                  {sectionsForClass.length === 0 ? (
                    <option value="">No sections available</option>
                  ) : (
                    sectionsForClass.map((item) => (
                      <option
                        key={`${item.classId}-${item.sectionId}`}
                        value={item.sectionId}
                      >
                        Section {item.sectionName}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="attendance-date"
                  className={labelClassName}
                >
                  Date
                </label>
                <input
                  id="attendance-date"
                  type="date"
                  value={date}
                  onChange={handleDateChange}
                  className={inputClassName}
                />
              </div>
            </div>

            <p className="mt-4 flex items-start gap-2 text-xs text-gray-500">
              <Info size={14} className="mt-0.5 shrink-0 text-[#3730A3]" />
              Attendance can only be submitted for your assigned class and
              section. Every active student must be marked exactly once.
            </p>
          </SectionCard>

          {!hasSelection ? (
            <SectionCard
              title="Attendance"
              subtitle="Select class, section and date to continue."
            >
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                  <CalendarDays size={22} />
                </div>
                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                  Select Class, Section &amp; Date
                </h4>
                <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                  Choose an assigned class, section and date to load active
                  students and attendance.
                </p>
              </div>
            </SectionCard>
          ) : loadingAttendance ? (
            <SectionCard
              title="Attendance"
              subtitle="Loading students and attendance..."
            >
              <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-10">
                <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
                <p className="text-sm text-gray-500">
                  Loading students and attendance...
                </p>
              </div>
            </SectionCard>
          ) : attendanceError ? (
            <SectionCard
              title="Attendance"
              subtitle="Unable to load attendance for the selected class, section and date."
            >
              <div className="flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <AlertCircle size={22} />
                </div>
                <h4 className="mt-4 text-sm font-semibold text-red-700">
                  Failed to load attendance
                </h4>
                <p className="mt-1 max-w-md text-sm text-red-600">
                  {attendanceError}
                </p>
                <button
                  type="button"
                  onClick={handleAttendanceRetry}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
                >
                  <RefreshCw size={15} />
                  Try again
                </button>
              </div>
            </SectionCard>
          ) : !attendance ? (
            <SectionCard
              title="Attendance"
              subtitle="Loading students and attendance..."
            >
              <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-10">
                <Loader2 className="h-7 w-7 animate-spin text-[#3730A3]" />
                <p className="text-sm text-gray-500">
                  Loading students and attendance...
                </p>
              </div>
            </SectionCard>
          ) : (
            <>
              {/* Summary Statistics */}
              <section className="space-y-3">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {summaryStats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                      <div
                        key={stat.label}
                        className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-500">
                              {stat.label}
                            </p>
                            <p className="mt-2 text-2xl font-bold tracking-tight text-[#1F2937]">
                              {stat.value}
                            </p>
                          </div>
                          <div
                            className={`shrink-0 rounded-xl p-3 ${stat.bg} ${stat.color}`}
                          >
                            <Icon size={22} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="text-xs text-gray-500">
                  {attendance.submitted
                    ? `Summary for submitted attendance on ${formatDateValue(
                        date
                      )}.`
                    : "Summary updates as you mark each student."}
                </p>
              </section>

              {attendance.submitted ? (
                <>
                  {/* Submitted Banner */}
                  <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
                    <div className="shrink-0 rounded-xl bg-emerald-100 p-2.5 text-emerald-700">
                      <CheckCircle2 size={22} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-semibold text-emerald-900">
                        Attendance Already Submitted
                      </h2>
                      <p className="mt-1 text-sm text-emerald-800">
                        Attendance for {selectedClassName} / Section{" "}
                        {selectedSectionName} on {formatDateValue(date)} has
                        been submitted and cannot be submitted again. You can
                        edit individual records that you marked.
                      </p>
                      {submittedRecords.some(
                        (record) => record.markedBy !== teacherId
                      ) && (
                        <p className="mt-2 flex items-start gap-1.5 text-xs font-medium text-emerald-800">
                          <Lock size={13} className="mt-0.5 shrink-0" />
                          Records marked by another teacher are read-only for
                          you.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Submitted Records */}
                  <SectionCard
                    title="Submitted Attendance Records"
                    subtitle={`${submittedRecords.length} record${
                      submittedRecords.length === 1 ? "" : "s"
                    } for ${selectedClassName} / Section ${selectedSectionName} on ${formatDateValue(
                      date
                    )}.`}
                  >
                    {submittedRecords.length === 0 ? (
                      <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                          <ClipboardCheck size={22} />
                        </div>
                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                          No Attendance Records Found
                        </h4>
                        <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                          No submitted attendance records were returned for
                          this selection.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[980px] text-left text-sm">
                          <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                              <th className="px-4 py-3 font-semibold">
                                Student
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Status
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Marked By
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Marked On
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Last Updated
                              </th>
                              <th className="px-4 py-3 text-right font-semibold">
                                Actions
                              </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-indigo-50">
                            {submittedRecords.map((record) => {
                              const canEdit = record.markedBy === teacherId;

                              return (
                                <tr
                                  key={record.attendanceId}
                                  className="transition hover:bg-indigo-50/30"
                                >
                                  <td className="px-4 py-3 align-middle">
                                    <div className="flex items-center gap-3">
                                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-[#3730A3]">
                                        {getInitials(record.studentName)}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="truncate font-semibold text-gray-800">
                                          {record.studentName ||
                                            "Unknown student"}
                                        </p>
                                        <p className="mt-0.5 text-xs text-gray-400">
                                          {record.studentId || "—"}
                                        </p>
                                      </div>
                                    </div>
                                  </td>

                                  <td className="px-4 py-3 align-middle">
                                    <Badge
                                      className={
                                        statusStyles[record.status] ||
                                        "bg-gray-100 text-gray-600"
                                      }
                                    >
                                      {record.status || "—"}
                                    </Badge>
                                  </td>

                                  <td className="px-4 py-3 align-middle">
                                    <p className="whitespace-nowrap text-sm font-medium text-gray-800">
                                      {record.markedByName ||
                                        record.markedBy ||
                                        "—"}
                                    </p>
                                    {record.markedByName &&
                                      record.markedBy && (
                                        <p className="mt-0.5 whitespace-nowrap text-xs text-gray-400">
                                          {record.markedBy}
                                        </p>
                                      )}
                                  </td>

                                  <td className="whitespace-nowrap px-4 py-3 align-middle text-sm text-gray-600">
                                    {formatDateTime(record.createdAt)}
                                  </td>

                                  <td className="px-4 py-3 align-middle">
                                    {record.updatedBy ||
                                    record.updatedByName ? (
                                      <>
                                        <p className="whitespace-nowrap text-sm font-medium text-indigo-700">
                                          {record.updatedByName ||
                                            record.updatedBy}
                                        </p>
                                        <p className="mt-0.5 whitespace-nowrap text-xs text-gray-400">
                                          {formatDateTime(record.updatedAt)}
                                        </p>
                                      </>
                                    ) : (
                                      <span className="text-sm text-gray-400">
                                        —
                                      </span>
                                    )}
                                  </td>

                                  <td className="px-4 py-3 align-middle">
                                    <div className="flex justify-end">
                                      {canEdit ? (
                                        <button
                                          type="button"
                                          onClick={() => openEdit(record)}
                                          title={`Edit attendance for ${
                                            record.studentName || "student"
                                          }`}
                                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
                                        >
                                          <Pencil size={14} />
                                          Edit Status
                                        </button>
                                      ) : (
                                        <span
                                          title="Only the teacher who marked this record can edit it."
                                          className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-2 text-xs font-medium text-gray-500"
                                        >
                                          <Lock size={13} />
                                          View Only
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </SectionCard>
                </>
              ) : (
                <SectionCard
                  title="Mark Attendance"
                  subtitle={`Mark PRESENT or ABSENT for every active student in ${selectedClassName} / Section ${selectedSectionName} on ${formatDateValue(
                    date
                  )}.`}
                >
                  {students.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                        <Users size={22} />
                      </div>
                      <h4 className="mt-4 text-sm font-semibold text-gray-800">
                        No Active Students Found
                      </h4>
                      <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">
                        There are no active students in the selected class and
                        section. Attendance cannot be submitted.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => markAll("PRESENT")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                          >
                            <CheckCircle2 size={14} />
                            Mark All Present
                          </button>

                          <button
                            type="button"
                            onClick={() => markAll("ABSENT")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                          >
                            <XCircle size={14} />
                            Mark All Absent
                          </button>
                        </div>

                        <p className="text-xs text-gray-500">
                          All {students.length} active student
                          {students.length === 1 ? "" : "s"} must be marked
                          before submitting.
                        </p>
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-indigo-100/70">
                        <table className="w-full min-w-[760px] text-left text-sm">
                          <thead className="bg-[#F8F7FF] text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                              <th className="px-4 py-3 font-semibold">
                                Roll No
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Student
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Student ID
                              </th>
                              <th className="px-4 py-3 font-semibold">
                                Attendance
                              </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-indigo-50">
                            {students.map((student) => {
                              const selectedStatus =
                                marks[student.studentId];

                              return (
                                <tr
                                  key={student.studentId}
                                  className="transition hover:bg-indigo-50/30"
                                >
                                  <td className="whitespace-nowrap px-4 py-3 align-middle text-sm font-medium text-gray-700">
                                    {student.rollNumber || "—"}
                                  </td>

                                  <td className="px-4 py-3 align-middle">
                                    <div className="flex items-center gap-3">
                                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-[#3730A3]">
                                        {getInitials(student.name)}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="truncate font-semibold text-gray-800">
                                          {student.name ||
                                            "Unknown student"}
                                        </p>
                                        <p className="mt-0.5 text-xs text-gray-400">
                                          {student.className ||
                                            selectedClassName}{" "}
                                          / Section{" "}
                                          {student.sectionName ||
                                            selectedSectionName}
                                        </p>
                                      </div>
                                    </div>
                                  </td>

                                  <td className="whitespace-nowrap px-4 py-3 align-middle text-sm text-gray-600">
                                    {student.studentId || "—"}
                                  </td>

                                  <td className="px-4 py-3 align-middle">
                                    <div className="inline-flex rounded-xl border border-indigo-100 bg-[#F8F7FF] p-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setStudentStatus(
                                            student.studentId,
                                            "PRESENT"
                                          )
                                        }
                                        aria-pressed={
                                          selectedStatus === "PRESENT"
                                        }
                                        className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                          selectedStatus === "PRESENT"
                                            ? "bg-emerald-600 text-white shadow-sm"
                                            : "text-gray-500 hover:bg-white"
                                        }`}
                                      >
                                        <CheckCircle2 size={14} />
                                        Present
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          setStudentStatus(
                                            student.studentId,
                                            "ABSENT"
                                          )
                                        }
                                        aria-pressed={
                                          selectedStatus === "ABSENT"
                                        }
                                        className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                          selectedStatus === "ABSENT"
                                            ? "bg-red-600 text-white shadow-sm"
                                            : "text-gray-500 hover:bg-white"
                                        }`}
                                      >
                                        <XCircle size={14} />
                                        Absent
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="mt-6 flex flex-col gap-4 border-t border-indigo-50 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-gray-500">
                          Total:{" "}
                          <span className="font-semibold text-gray-800">
                            {activeSummary.totalRecordedDays}
                          </span>{" "}
                          · Present:{" "}
                          <span className="font-semibold text-emerald-700">
                            {activeSummary.presentDays}
                          </span>{" "}
                          · Absent:{" "}
                          <span className="font-semibold text-red-700">
                            {activeSummary.absentDays}
                          </span>
                        </p>

                        <button
                          type="button"
                          onClick={openConfirm}
                          disabled={submitting}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                        >
                          <Send size={16} />
                          Submit Attendance
                        </button>
                      </div>
                    </>
                  )}
                </SectionCard>
              )}
            </>
          )}
        </>
      )}

      {/* Submit Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={closeConfirm}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-indigo-100 p-2.5 text-[#3730A3]">
                  <ClipboardCheck size={22} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Confirm Attendance Submission
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Please review the attendance summary before submitting.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeConfirm}
                disabled={submitting}
                aria-label="Close confirmation modal"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-indigo-50 p-4">
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Class</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {selectedClassName}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Section</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    Section {selectedSectionName}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Date</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {formatDateValue(date)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Total Active Students
                  </p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {students.length}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Present</p>
                  <p className="mt-1 font-semibold text-emerald-700">
                    {activeSummary.presentDays}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Absent</p>
                  <p className="mt-1 font-semibold text-red-700">
                    {activeSummary.absentDays}
                  </p>
                </div>
              </div>
            </div>

            {activeSummary.unmarked > 0 ? (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                {activeSummary.unmarked} student
                {activeSummary.unmarked === 1 ? " is" : "s are"} not marked
                yet. Cancel and mark every student before submitting.
              </p>
            ) : (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <Info size={15} className="mt-0.5 shrink-0" />
                Every active student will be recorded exactly once. After
                submission, you can only edit individual records that you
                marked.
              </p>
            )}

            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeConfirm}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={
                  submitting ||
                  activeSummary.unmarked > 0 ||
                  students.length === 0
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}
                {submitting ? "Submitting..." : "Confirm & Submit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Attendance Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={closeEdit}
        >
          <form
            onSubmit={handleUpdate}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
                  <Pencil size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Edit Attendance Record
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-500">
                    You can only edit records you marked.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeEdit}
                disabled={updating}
                aria-label="Close edit modal"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="rounded-xl bg-indigo-50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-[#3730A3]">
                  {getInitials(editTarget.studentName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-gray-900">
                    {editTarget.studentName || "Unknown student"}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {editTarget.studentId || "—"}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Class & Section</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {editTarget.className || selectedClassName} / Section{" "}
                    {editTarget.sectionName || selectedSectionName}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Date</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {formatDateValue(editTarget.date || date)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Current Status</p>
                  <div className="mt-1">
                    <Badge
                      className={
                        statusStyles[editTarget.status] ||
                        "bg-gray-100 text-gray-600"
                      }
                    >
                      {editTarget.status || "—"}
                    </Badge>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Attendance ID</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {editTarget.attendanceId || "—"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-100 p-4 text-sm">
              <p className="font-semibold text-gray-800">Record Information</p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Marked By</p>
                  <p className="mt-1 font-medium text-gray-800">
                    {formatActor(
                      editTarget.markedByName,
                      editTarget.markedBy
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Marked On</p>
                  <p className="mt-1 font-medium text-gray-800">
                    {formatDateTime(editTarget.createdAt)}
                  </p>
                </div>

                {(editTarget.updatedBy || editTarget.updatedByName) && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-gray-500">Last Updated</p>
                    <p className="mt-1 font-medium text-gray-800">
                      {formatActor(
                        editTarget.updatedByName,
                        editTarget.updatedBy
                      )}{" "}
                      on {formatDateTime(editTarget.updatedAt)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                New Status
              </label>

              <div className="grid grid-cols-2 gap-3">
                {["PRESENT", "ABSENT"].map((status) => {
                  const isPresent = status === "PRESENT";
                  const selected = editStatus === status;
                  const isCurrent = editTarget.status === status;

                  return (
                    <button
                      key={status}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setEditStatus(status)}
                      className={`flex items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-sm font-semibold transition ${
                        selected
                          ? isPresent
                            ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                            : "border-red-500 bg-red-50 text-red-800"
                          : "border-indigo-100 bg-[#F8F7FF]/60 text-gray-600 hover:bg-indigo-50"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {isPresent ? (
                          <CheckCircle2 size={17} />
                        ) : (
                          <XCircle size={17} />
                        )}
                        {isPresent ? "Present" : "Absent"}
                      </span>

                      {selected ? (
                        <span className="text-[11px] font-semibold uppercase tracking-wide">
                          Selected
                        </span>
                      ) : isCurrent ? (
                        <span className="text-[11px] font-medium text-gray-400">
                          Current
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {editStatus === editTarget.status && (
                <p className="mt-2 text-xs text-gray-500">
                  Select a different status to save an update.
                </p>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeEdit}
                disabled={updating}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  updating ||
                  editStatus === editTarget.status ||
                  (editStatus !== "PRESENT" && editStatus !== "ABSENT")
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {updating ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
