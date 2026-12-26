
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
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
          <BookOpen size={25} />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            My Homework
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            View homework assigned by your teachers.
          </p>
        </div>
      </div>

      {/* Student Class Information */}
      {!loading && student && (
        <div className="flex flex-wrap gap-6 rounded-xl border border-indigo-100 bg-white p-4 shadow-sm">
          <div>
            <p className="text-xs text-gray-500">Class</p>
            <p className="mt-1 font-semibold text-gray-900">
              {student.className || "N/A"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Section</p>
            <p className="mt-1 font-semibold text-gray-900">
              {student.sectionName || "N/A"}
            </p>
          </div>
        </div>
      )}

      {/* Homework Count */}
      {!loading && !error && (
        <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-white p-4 shadow-sm">
          <ClipboardList className="text-[#3730A3]" size={22} />
          <div>
            <p className="text-sm text-gray-500">Total Homework</p>
            <p className="text-xl font-bold text-gray-900">
              {homework.length}
            </p>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center rounded-xl border bg-white py-16">
          <Loader2
            className="animate-spin text-[#3730A3]"
            size={35}
          />
          <p className="mt-3 text-sm text-gray-500">
            Loading homework...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <AlertCircle className="mx-auto text-red-500" size={35} />
          <h3 className="mt-3 font-semibold text-red-700">
            Failed to load homework
          </h3>
          <p className="mt-1 text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && homework.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <BookOpen className="mx-auto text-gray-300" size={48} />

          <h3 className="mt-4 text-lg font-semibold text-gray-800">
            No Homework Available
          </h3>

          <p className="mt-2 text-sm text-gray-500">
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
                className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
              >
                {/* Title and Description */}
                <div className="border-b border-gray-100 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                        {item.homeworkId}
                      </span>

                      <h2 className="mt-2 text-lg font-bold text-gray-900">
                        {item.title}
                      </h2>
                    </div>

                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                      Published
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                    {item.description}
                  </p>
                </div>

                {/* Homework Details */}
                <div className="grid grid-cols-2 gap-4 p-5">
                  <div>
                    <p className="text-xs text-gray-400">Subject</p>
                    <p className="mt-1 text-sm font-semibold text-gray-800">
                      {item.subjectName || item.subjectId || "N/A"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Teacher</p>
                    <p className="mt-1 text-sm font-semibold text-gray-800">
                      {item.teacherName || item.teacherId || "N/A"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Class</p>
                    <p className="mt-1 text-sm font-semibold text-gray-800">
                      {student?.className ||
                        item.className ||
                        item.classId ||
                        "N/A"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Section</p>
                    <p className="mt-1 text-sm font-semibold text-gray-800">
                      {student?.sectionName ||
                        item.sectionName ||
                        item.sectionId ||
                        "N/A"}
                    </p>
                  </div>
                </div>

                {/* Due Date */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CalendarDays size={17} />
                    <span>Due: {formatDate(item.dueDate)}</span>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 text-xs font-semibold ${
                      overdue ? "text-red-600" : "text-green-600"
                    }`}
                  >
                    <Clock size={15} />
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
