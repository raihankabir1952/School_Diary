
"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  GraduationCap,
  Loader2,
  User,
  Users,
  AlertCircle,
  ClipboardList,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function ParentHomeworkPage() {
  const [children, setChildren] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [homework, setHomework] = useState([]);

  const [loadingChildren, setLoadingChildren] = useState(true);
  const [loadingHomework, setLoadingHomework] = useState(false);
  const [error, setError] = useState("");

  // Fetch linked children
  useEffect(() => {
    const fetchChildren = async () => {
      try {
        setLoadingChildren(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/parents/children`,
          {
            credentials: "include",
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to load children."
          );
        }

        const childrenData = result.data || [];

        setChildren(childrenData);

        if (childrenData.length > 0) {
          setSelectedStudentId(
            childrenData[0].studentId
          );
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingChildren(false);
      }
    };

    fetchChildren();
  }, []);

  // Fetch homework for selected child
  useEffect(() => {
    if (!selectedStudentId) {
      setHomework([]);
      return;
    }

    const fetchHomework = async () => {
      try {
        setLoadingHomework(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/homework/parent/my?studentId=${encodeURIComponent(
            selectedStudentId
          )}`,
          {
            credentials: "include",
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to load homework."
          );
        }

        setHomework(result.data || []);
      } catch (err) {
        setError(err.message);
        setHomework([]);
      } finally {
        setLoadingHomework(false);
      }
    };

    fetchHomework();
  }, [selectedStudentId]);

  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const selectedChild = children.find(
    (child) => child.studentId === selectedStudentId
  );

  if (loadingChildren) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Homework
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          View your child's assigned homework.
        </p>
      </div>

      {/* Child Selector */}
      {children.length > 0 && (
        <div className="rounded-xl border border-indigo-100 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-700" />
            <h2 className="font-semibold text-gray-800">
              Select Child
            </h2>
          </div>

          <select
            value={selectedStudentId}
            onChange={(e) =>
              setSelectedStudentId(e.target.value)
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
          >
            {children.map((child) => (
              <option
                key={child.studentId}
                value={child.studentId}
              >
                {child.name || child.studentName} (
                {child.studentId})
              </option>
            ))}
          </select>

          {selectedChild && (
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
              <span className="flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-indigo-600" />
                {selectedChild.className || "Class"}
              </span>

              <span className="flex items-center gap-1.5">
                <User className="h-4 w-4 text-indigo-600" />
                {selectedChild.sectionName || "Section"}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {/* No Children */}
      {children.length === 0 && !error && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-gray-400" />
          <h3 className="mt-3 font-semibold text-gray-800">
            No Linked Children
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            No student account is currently linked to your parent account.
          </p>
        </div>
      )}

      {/* Homework Loading */}
      {loadingHomework && (
        <div className="flex min-h-[200px] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-700" />
        </div>
      )}

      {/* Homework List */}
      {!loadingHomework &&
        selectedStudentId &&
        homework.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Assigned Homework
              </h2>

              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {homework.length}{" "}
                {homework.length === 1 ? "Assignment" : "Assignments"}
              </span>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {homework.map((item) => (
                <div
                  key={item.homeworkId}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  {/* Title */}
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-indigo-50 p-3">
                      <BookOpen className="h-6 w-6 text-indigo-700" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-gray-900">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-xs text-gray-500">
                        {item.homeworkId}
                      </p>
                    </div>

                    <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                      Published
                    </span>
                  </div>

                  {/* Description */}
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                    {item.description || "No description provided."}
                  </p>

                  {/* Information */}
                  <div className="mt-5 grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
                    <div>
                      <p className="text-xs text-gray-400">
                        Subject
                      </p>
                      <p className="mt-1 text-sm font-medium text-gray-800">
                        {item.subjectName ||
                          item.subjectId ||
                          "N/A"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-400">
                        Teacher
                      </p>
                      <p className="mt-1 text-sm font-medium text-gray-800">
                        {item.teacherName ||
                          item.teacherId ||
                          "N/A"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-400">
                        Class
                      </p>
                      <p className="mt-1 text-sm font-medium text-gray-800">
                        {item.className ||
                          item.classId ||
                          "N/A"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-400">
                        Section
                      </p>
                      <p className="mt-1 text-sm font-medium text-gray-800">
                        {item.sectionName ||
                          item.sectionId ||
                          "N/A"}
                      </p>
                    </div>
                  </div>

                  {/* Due Date */}
                  <div className="mt-4 flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-3 text-sm text-indigo-800">
                    <CalendarDays className="h-4 w-4 shrink-0" />
                    <span>
                      Due Date:{" "}
                      <strong>
                        {formatDate(item.dueDate)}
                      </strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

      {/* Empty Homework */}
      {!loadingHomework &&
        selectedStudentId &&
        homework.length === 0 &&
        !error && (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
            <ClipboardList className="mx-auto h-10 w-10 text-gray-400" />

            <h3 className="mt-3 font-semibold text-gray-800">
              No Homework Available
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              There is currently no published homework for this child.
            </p>
          </div>
        )}
    </div>
  );
}
