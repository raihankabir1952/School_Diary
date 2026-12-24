"use client";

import { useState } from "react";
import {
  Baby,
  ClipboardCheck,
  ListTodo,
  NotebookPen,
  Trophy,
  Bell,
  CalendarPlus,
  FileText,
  MapPin,
  GraduationCap,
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

/* Static demo data — switching child updates the overview below. */
const children = [
  {
    id: "ayaan",
    name: "Ayaan Khan",
    classLabel: "Class 8-B · Roll 12",
    initial: "A",
    attendance: "96%",
    presentDays: "118 of 123 days",
    pendingHomework: "3",
    diaryUpdates: "12 this week",
    termAttendance: 96,
    weekly: [
      { label: "Sun", value: 100 },
      { label: "Mon", value: 100 },
      { label: "Tue", value: 100 },
      { label: "Wed", value: 100 },
      { label: "Thu", value: 100 },
    ],
    diary: [
      { title: "Mathematics — Chapter 5: Algebra", description: "Homework: Exercise 5.2, Q 1–10 · due tomorrow", time: "Today, 9:05 AM" },
      { title: "Science — Photosynthesis", description: "Diagram drawn in class, reviewed by teacher.", time: "Yesterday" },
    ],
    homework: [
      { title: "Mathematics — Exercise 5.2, Q 1–10", due: "Due tomorrow" },
      { title: "English — Essay: My School", due: "Due tomorrow" },
      { title: "Science — Photosynthesis diagram", due: "Due Friday" },
    ],
    notifications: [
      { title: "New diary entry published", description: "Mathematics diary updated by Ms. Sarah.", time: "1 hour ago" },
      { title: "Attendance marked present", description: "Ayaan was marked present today.", time: "Today, 8:10 AM" },
    ],
  },
  {
    id: "maria",
    name: "Maria Khan",
    classLabel: "Class 5-A · Roll 7",
    initial: "M",
    attendance: "92%",
    presentDays: "113 of 123 days",
    pendingHomework: "2",
    diaryUpdates: "9 this week",
    termAttendance: 92,
    weekly: [
      { label: "Sun", value: 100 },
      { label: "Mon", value: 100 },
      { label: "Tue", value: 0 },
      { label: "Wed", value: 100 },
      { label: "Thu", value: 100 },
    ],
    diary: [
      { title: "Bangla — Reading Practice", description: "Read pages 42–45 aloud in class.", time: "Today, 10:15 AM" },
      { title: "Mathematics — Fractions", description: "Homework: Worksheet 3, Q 1–8 · due Friday", time: "Yesterday" },
    ],
    homework: [
      { title: "Mathematics — Worksheet 3, Q 1–8", due: "Due Friday" },
      { title: "English — Spelling words list", due: "Due Monday" },
    ],
    notifications: [
      { title: "New diary entry published", description: "Bangla reading update from Ms. Rina.", time: "2 hours ago" },
      { title: "Absence note", description: "Maria was absent on Tuesday. Sick leave on record.", time: "Yesterday" },
    ],
  },
];

const upcomingActivities = [
  { title: "Annual Sports Day", description: "Friday · School Playground", time: "In 2 days" },
  { title: "Science Fair", description: "Next Monday · Main Hall", time: "In 5 days" },
];

const ParentDashboardPage = () => {
  const [selectedId, setSelectedId] = useState(children[0].id);
  const child = children.find((c) => c.id === selectedId) ?? children[0];

  const statistics = [
    { title: "Children Overview", value: "2", sub: "Ayaan (8-B) · Maria (5-A)", icon: Baby, color: "bg-indigo-100 text-[#3730A3]" },
    { title: `${child.name.split(" ")[0]}'s Attendance`, value: child.attendance, sub: child.presentDays, icon: ClipboardCheck, color: "bg-emerald-100 text-emerald-600" },
    { title: "Pending Homework", value: child.pendingHomework, sub: "For the selected child", icon: ListTodo, color: "bg-amber-100 text-amber-600" },
    { title: "Diary Updates", value: child.diaryUpdates, sub: "For the selected child", icon: NotebookPen, color: "bg-sky-100 text-sky-600" },
  ];

  return (
    <div className="space-y-8">
      <WelcomeSection
        title="Welcome back, Farhana Khan!"
        subtitle="Follow your children's school day at a glance."
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
          <GraduationCap size={16} />
          2 children at Green Valley School
        </span>
      </WelcomeSection>

      {/* Child selector (demo) */}
      <section
        aria-label="Select child"
        className="rounded-2xl border border-indigo-50 bg-white p-5 shadow-sm sm:p-6"
      >
        <h3 className="text-lg font-bold text-[#1F2937]">Select a child</h3>
        <p className="mt-1 text-sm text-gray-500">
          Switch between your children to see their overview. (Demo data)
        </p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {children.map((c) => {
            const isSelected = c.id === selectedId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                aria-pressed={isSelected}
                className={`flex items-center gap-4 rounded-xl border px-4 py-3 text-left transition ${
                  isSelected
                    ? "border-[#3730A3] bg-indigo-50 ring-1 ring-[#3730A3]"
                    : "border-indigo-100 bg-white hover:bg-indigo-50"
                }`}
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-bold ${
                    isSelected
                      ? "bg-[#3730A3] text-white"
                      : "bg-indigo-100 text-[#3730A3]"
                  }`}
                >
                  {c.initial}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[#1F2937]">
                    {c.name}
                  </span>
                  <span className="block text-xs text-gray-500">{c.classLabel}</span>
                </span>
                <Badge
                  className={
                    isSelected
                      ? "bg-[#3730A3] text-white"
                      : "bg-indigo-50 text-[#3730A3]"
                  }
                >
                  {isSelected ? "Viewing" : "View"}
                </Badge>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <SectionCard title="Recent Diary Updates" subtitle={`Latest diary entries for ${child.name}.`} className="xl:col-span-2">
          <div className="space-y-6">
            {child.diary.map((entry, index) => (
              <div key={index} className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600">
                  <FileText size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-semibold text-gray-800">{entry.title}</h4>
                  <p className="mt-1 text-sm text-gray-500">{entry.description}</p>
                  <p className="mt-2 text-xs text-gray-400">{entry.time}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <QuickActions
          actions={[
            { label: "View Child's Diary", description: `Diary entries for ${child.name.split(" ")[0]}`, href: "/parent-dashboard/diary", icon: NotebookPen },
            { label: "View Attendance", description: "Attendance summary and record", href: "/parent-dashboard/attendance", icon: ClipboardCheck },
            { label: "Apply for Leave", description: "Submit a leave application", href: "/parent-dashboard/leaves", icon: CalendarPlus },
          ]}
        />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <SectionCard title="Attendance Summary" subtitle={`${child.name} · this week.`}>
          <div className="space-y-5">
            <ProgressRow label="This term" value={child.termAttendance} barClass="bg-[#3730A3]" />
          </div>
          <div className="mt-8">
            <p className="mb-4 text-sm font-semibold text-[#1F2937]">This week (% present)</p>
            <WeeklyBars data={child.weekly} />
          </div>
        </SectionCard>

        <SectionCard title="Pending Homework" subtitle="Tasks due soon.">
          <div className="space-y-4">
            {child.homework.map((task, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3"
              >
                <p className="text-sm font-medium text-gray-700">{task.title}</p>
                <Badge className="bg-amber-100 text-amber-700">{task.due}</Badge>
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="space-y-6 lg:col-span-2 xl:col-span-1">
          <SectionCard title="Upcoming Activities" subtitle="School events to look forward to.">
            <div className="space-y-6">
              {upcomingActivities.map((activity, index) => (
                <div key={index} className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                    <Trophy size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-semibold text-gray-800">{activity.title}</h4>
                    <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                      <MapPin size={13} /> {activity.description}
                    </p>
                    <p className="mt-2 text-xs text-gray-400">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Recent Notifications" subtitle="Latest updates for your family.">
            <ActivityFeed items={child.notifications} icon={Bell} />
          </SectionCard>
        </div>
      </section>
    </div>
  );
};

export default ParentDashboardPage;
