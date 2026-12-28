
"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Clock,
  Loader2,
  AlertCircle,
  ClipboardList,
} from "lucide-react";
import { toast } from "sonner";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const StudentHomeworkPage = () => {
  const [homework, setHomework] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const [homeworkResponse, profileResponse] = await Promise.all([
          fetch(`${API_URL}/api/homework/student/my`, {
            credentials: "include",
          }),
          fetch(`${API_URL}/api/students/my-profile`, {
            credentials: "include",
          }),
        ]);

        const [homeworkResult, profileResult] = await Promise.all([
          homeworkResponse.json(),
          profileResponse.json(),
        ]);

        if (!homeworkResponse.ok || !homeworkResult.success) {
          throw new Error(
            homeworkResult.message || "Failed to load homework."
          );
        }

        if (!profileResponse.ok || !profileResult.success) {
          throw new Error(
            profileResult.message || "Failed to load student profile."
          );
        }

        setHomework(homeworkResult.data || []);
        setStudent(profileResult.data);
      } catch (err) {
        setError(err.message || "Something went wrong.");
        toast.error(err.message || "Failed to load homework.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const isOverdue = (dueDate) => {
    if (!dueDate) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    return due < today;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-[#3730A3]">
          <BookOpen size={24} />
        </div>

        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            My Homework
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
            View homework assigned by your teachers.
          </p>
        </div>
      </div>

      {/* Student Class Information */}
      {!loading && student && (
        <section className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
              <p className="text-xs font-medium text-gray-500">Class</p>
              <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                {student.className || "N/A"}
              </p>
            </div>

            <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
              <p className="text-xs font-medium text-gray-500">Section</p>
              <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                {student.sectionName || "N/A"}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Homework Count */}
      {!loading && !error && (
        <div className="flex items-center gap-3 rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#3730A3]">
            <ClipboardList size={22} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Total Homework</p>
            <p className="text-2xl font-bold tracking-tight text-[#1F2937]">
              {homework.length}
            </p>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-indigo-100/70 bg-white py-16 shadow-sm">
          <Loader2
            className="h-8 w-8 animate-spin text-[#3730A3]"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-gray-500">
            Loading homework...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
          <AlertCircle className="mx-auto text-red-500" size={34} />
          <h3 className="mt-3 font-semibold text-red-700">
            Failed to load homework
          </h3>
          <p className="mt-1 break-words text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && homework.length === 0 && (
        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center sm:py-14">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-400">
            <BookOpen size={28} />
          </div>

          <h3 className="mt-4 text-lg font-bold text-[#1F2937]">
            No Homework Available
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
            Your teachers have not assigned any homework yet.
          </p>
        </div>
      )}

      {/* Homework List */}
      {!loading && !error && homework.length > 0 && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {homework.map((item) => {
            const overdue = isOverdue(item.dueDate);

            return (
              <div
                key={item.homeworkId}
                className="flex flex-col overflow-hidden rounded-2xl border border-indigo-100/70 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
              >
                {/* Title and Description */}
                <div className="border-b border-indigo-50 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[#3730A3]">
                        {item.homeworkId}
                      </span>

                      <h2 className="mt-1.5 break-words text-lg font-bold tracking-tight text-[#1F2937]">
                        {item.title}
                      </h2>
                    </div>

                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      Published
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-600">
                    {item.description}
                  </p>
                </div>

                {/* Homework Details */}
                <div className="grid flex-1 grid-cols-2 gap-3 p-5 sm:p-6">
                  <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                    <p className="text-xs font-medium text-gray-500">Subject</p>
                    <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                      {item.subjectName || item.subjectId || "N/A"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                    <p className="text-xs font-medium text-gray-500">Teacher</p>
                    <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                      {item.teacherName || item.teacherId || "N/A"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                    <p className="text-xs font-medium text-gray-500">Class</p>
                    <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                      {student?.className ||
                        item.className ||
                        item.classId ||
                        "N/A"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4">
                    <p className="text-xs font-medium text-gray-500">Section</p>
                    <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                      {student?.sectionName ||
                        item.sectionName ||
                        item.sectionId ||
                        "N/A"}
                    </p>
                  </div>
                </div>

                {/* Due Date */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-50 bg-[#F8F7FF] px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CalendarDays size={17} className="shrink-0 text-[#3730A3]" />
                    <span>Due: {formatDate(item.dueDate)}</span>
                  </div>

                  <div
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      overdue
                        ? "bg-red-50 text-red-600"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    <Clock size={14} />
                    {overdue ? "Overdue" : "Upcoming"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentHomeworkPage;
