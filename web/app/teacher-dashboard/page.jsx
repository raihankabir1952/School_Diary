"use client";

import { useEffect, useState } from "react";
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
} from "lucide-react";
import { toast } from "sonner";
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

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const joinList = (values) =>
  Array.isArray(values) && values.length > 0 ? values.join(", ") : "Not assigned";

const schedule = [
  { time: "08:00 – 08:45", subject: "Mathematics", room: "Room 304 · Class 8-B", status: "Completed" },
  { time: "09:00 – 09:45", subject: "Mathematics", room: "Room 304 · Class 8-B", status: "Completed" },
  { time: "10:00 – 10:45", subject: "Science", room: "Science Lab · Class 9-A", status: "Next" },
  { time: "11:15 – 12:00", subject: "Mathematics", room: "Room 201 · Class 7-C", status: "Upcoming" },
  { time: "12:15 – 13:00", subject: "Homeroom / Diary", room: "Room 304 · Class 8-B", status: "Upcoming" },
];

const diaryEntries = [
  { title: "Mathematics — Chapter 5: Algebra", description: "Class 8-B · Homework: Exercise 5.2, Q 1–10", time: "Today, 9:05 AM", badge: "Published", badgeClass: "bg-emerald-100 text-emerald-700" },
  { title: "Science — Photosynthesis", description: "Class 9-A · Lab notes attached", time: "Today, 8:20 AM", badge: "Published", badgeClass: "bg-emerald-100 text-emerald-700" },
  { title: "Mathematics — Quadratic Equations", description: "Class 7-C · Draft saved, not yet shared", time: "Yesterday", badge: "Draft", badgeClass: "bg-amber-100 text-amber-700" },
];

const recentActivities = [
  { title: "Attendance submitted", description: "Class 8-B attendance was marked for today.", time: "20 minutes ago" },
  { title: "Diary entry published", description: "Mathematics diary for Class 8-B was published.", time: "1 hour ago" },
  { title: "Homework reviewed", description: "32 submissions reviewed for Class 9-A.", time: "3 hours ago" },
  { title: "Leave application received", description: "A student from Class 7-C applied for leave.", time: "Yesterday" },
];

const weeklyAttendance = [
  { label: "Sun", value: 94 },
  { label: "Mon", value: 92 },
  { label: "Tue", value: 95 },
  { label: "Wed", value: 90 },
  { label: "Thu", value: 93 },
];

const TeacherDashboardPage = () => {
  const [teacher, setTeacher] = useState(null);

  // Fetch the logged-in teacher's real profile
  useEffect(() => {
    let cancelled = false;

    const fetchTeacherProfile = async () => {
      try {
        const response = await fetch(`${API_URL}/api/teachers/my-profile`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch teacher profile.");
        }

        if (!cancelled) setTeacher(result.data);
      } catch (error) {
        if (!cancelled) toast.error(error.message);
      }
    };

    fetchTeacherProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = teacher?.name?.trim().split(/\s+/)[0];

  const statistics = [
    { title: "Assigned Classes", value: String(teacher?.assignedClasses?.length ?? 0), sub: joinList(teacher?.assignedClasses), icon: School, color: "bg-indigo-100 text-[#3730A3]" },
    { title: "Assigned Sections", value: String(teacher?.assignedSections?.length ?? 0), sub: joinList(teacher?.assignedSections), icon: GraduationCap, color: "bg-sky-100 text-sky-600" },
    { title: "Assigned Subjects", value: String(teacher?.assignedSubjects?.length ?? 0), sub: joinList(teacher?.assignedSubjects), icon: NotebookPen, color: "bg-amber-100 text-amber-600" },
    { title: "Designation", value: teacher?.designation || "Not provided", sub: teacher?.qualification || "Qualification not provided", icon: Briefcase, color: "bg-emerald-100 text-emerald-600" },
  ];

  return (
  <div className="space-y-8">
    <WelcomeSection
      title={firstName ? `Welcome back, ${firstName}!` : "Welcome back!"}
      subtitle="Here's what's happening in your classes today."
    >
      {teacher && (
        <div className="flex flex-wrap gap-2">
          {teacher.designation && (
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700">
              <Briefcase size={16} />
              {teacher.designation}
            </span>
          )}
          {joinList(teacher.assignedClasses) !== "Not assigned" && (
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
              <School size={16} />
              Class {joinList(teacher.assignedClasses)}
            </span>
          )}
          {joinList(teacher.assignedSections) !== "Not assigned" && (
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
              <GraduationCap size={16} />
              Section {joinList(teacher.assignedSections)}
            </span>
          )}
          {joinList(teacher.assignedSubjects) !== "Not assigned" && (
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
              <NotebookPen size={16} />
              {joinList(teacher.assignedSubjects)}
            </span>
          )}
        </div>
      )}
    </WelcomeSection>

    <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {statistics.map((item) => (
        <StatCard key={item.title} {...item} />
      ))}
    </section>

    <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <SectionCard
        title="Today's Class Schedule"
        subtitle="Your lessons for today (demo)."
        actionLabel="View Schedule"
        actionHref="/teacher-dashboard/schedule"
        className="xl:col-span-2"
      >
        <div className="space-y-4">
          {schedule.map((lesson, index) => (
            <div
              key={index}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3 sm:flex-nowrap"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#3730A3] shadow-sm">
                <Clock size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1F2937]">{lesson.subject}</p>
                <p className="text-xs text-gray-500">
                  {lesson.time} · {lesson.room}
                </p>
              </div>
              <Badge
                className={
                  lesson.status === "Completed"
                    ? "bg-emerald-100 text-emerald-700"
                    : lesson.status === "Next"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-indigo-50 text-[#3730A3]"
                }
              >
                {lesson.status}
              </Badge>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Today's Attendance" subtitle="Present students by class.">
        <div className="space-y-5">
          <ProgressRow label="Class 8-B" value={94} barClass="bg-[#3730A3]" />
          <ProgressRow label="Class 9-A" value={91} barClass="bg-[#38BDF8]" />
          <ProgressRow label="Class 7-C" value={89} barClass="bg-[#F59E0B]" />
        </div>
        <div className="mt-8">
          <p className="mb-4 text-sm font-semibold text-[#1F2937]">This week</p>
          <WeeklyBars data={weeklyAttendance} />
        </div>
      </SectionCard>
    </section>

    <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <SectionCard
        title="Recent Diary Entries"
        subtitle="Latest entries you published."
        actionLabel="View All"
        actionHref="/teacher-dashboard/diary"
        className="xl:col-span-2"
      >
        <div className="space-y-6">
          {diaryEntries.map((entry, index) => (
            <div key={index} className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <FileText size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold text-gray-800">{entry.title}</h4>
                  <Badge className={entry.badgeClass}>{entry.badge}</Badge>
                </div>
                <p className="mt-1 text-sm text-gray-500">{entry.description}</p>
                <p className="mt-2 flex items-center gap-1 text-xs text-gray-400">
                  <Clock size={13} /> {entry.time}
                </p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="space-y-6">
        <QuickActions
          actions={[
            { label: "Create Diary", description: "Write today's diary entry", href: "/teacher-dashboard/diary", icon: PencilLine },
            { label: "Take Attendance", description: "Mark attendance for your class", href: "/teacher-dashboard/attendance", icon: ClipboardCheck },
            { label: "Apply for Leave", description: "Submit a leave application", href: "/teacher-dashboard/leaves", icon: CalendarPlus },
          ]}
        />
        <SectionCard title="Recent Activities" subtitle="Your latest actions.">
          <ActivityFeed items={recentActivities} icon={Activity} />
        </SectionCard>
      </div>
    </section>
  </div>
  );
};

export default TeacherDashboardPage;
