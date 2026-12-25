"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  Hash,
  Loader2,
  NotebookPen,
  Trophy,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard, WelcomeSection } from "@/components/dashboard/widgets";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Format Date For Display (same as Student Profile page)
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

// Subtle entrance animation wrapper (respects reduced-motion)
const MotionSection = ({ reduceMotion, delay = 0, className = "", children }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : delay }}
  >
    {children}
  </motion.div>
);

// Honest empty state for sections without a backend API yet
const EmptyState = ({ icon: Icon, color, title, message }) => (
  <div className="flex flex-col items-center px-4 py-6 text-center">
    <div className={`flex h-12 w-12 items-center justify-center rounded-full ${color}`}>
      <Icon size={22} />
    </div>
    <h4 className="mt-4 text-sm font-semibold text-gray-800">{title}</h4>
    <p className="mt-1 max-w-xs text-sm text-gray-500">{message}</p>
  </div>
);

// Academic information row
const AcademicField = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
    <p className="flex items-center gap-2 text-xs font-medium text-gray-500">
      <Icon size={14} className="text-[#3730A3]" />
      {label}
    </p>
    <p className="mt-1.5 text-sm font-semibold text-[#1F2937]">{value || "Not provided"}</p>
  </div>
);

const StudentDashboardPage = () => {
  const reduceMotion = useReducedMotion();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch logged-in student profile (same pattern as Student Profile page)
  useEffect(() => {
    let cancelled = false;

    const fetchStudentProfile = async () => {
      try {
        const response = await fetch(`${API_URL}/api/students/my-profile`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch student profile.");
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
        <h2 className="text-xl font-semibold text-gray-800">Profile Not Available</h2>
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
    { icon: CalendarDays, label: "Admission Date", value: formatDate(student.admissionDate) },
  ];

  return (
    <div className="space-y-8">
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

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <MotionSection reduceMotion={reduceMotion} delay={0.1} className="h-full xl:col-span-2">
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
                      student.accountStatus === "ACTIVE" ? "bg-emerald-500" : "bg-red-500"
                    }`}
                  />
                  {student.accountStatus || "Not provided"}
                </p>
              </div>
            </div>
          </SectionCard>
        </MotionSection>

        <MotionSection reduceMotion={reduceMotion} delay={0.18} className="h-full">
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

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <MotionSection reduceMotion={reduceMotion} delay={0.26} className="h-full xl:col-span-2">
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

        <MotionSection reduceMotion={reduceMotion} delay={0.34} className="h-full">
          <SectionCard
            title="Notices"
            subtitle="Latest school notices."
            className="h-full"
          >
            <EmptyState
              icon={Bell}
              color="bg-indigo-100 text-[#3730A3]"
              title="No notices yet"
              message="School notices will appear here once they are published."
            />
          </SectionCard>
        </MotionSection>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <MotionSection reduceMotion={reduceMotion} delay={0.42} className="h-full xl:col-span-2">
          <SectionCard
            title="Upcoming Activities"
            subtitle="What's coming up at school."
            className="h-full"
          >
            <EmptyState
              icon={Trophy}
              color="bg-amber-100 text-amber-600"
              title="No upcoming activities yet"
              message="School activities and events will appear here once they are scheduled."
            />
          </SectionCard>
        </MotionSection>
      </section>
    </div>
  );
};

export default StudentDashboardPage;
