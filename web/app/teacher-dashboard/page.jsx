import {
  School,
  GraduationCap,
  NotebookPen,
  ClipboardCheck,
  CalendarDays,
  Clock,
  Activity,
  PencilLine,
  CalendarPlus,
  FileText,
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

const statistics = [
  { title: "Total Assigned Classes", value: "6", sub: "Class 8-B is your home class", icon: School, color: "bg-indigo-100 text-[#3730A3]" },
  { title: "Total Students", value: "174", sub: "Across all assigned classes", icon: GraduationCap, color: "bg-sky-100 text-sky-600" },
  { title: "Diary Entries Published", value: "128", sub: "+14 entries this week", icon: NotebookPen, color: "bg-amber-100 text-amber-600" },
  { title: "Today's Attendance", value: "92%", sub: "160 of 174 students present", icon: ClipboardCheck, color: "bg-emerald-100 text-emerald-600" },
];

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

const TeacherDashboardPage = () => (
  <div className="space-y-8">
    <WelcomeSection
      title="Welcome back, Sarah Rahman!"
      subtitle="Here's what's happening in your classes today."
    >
      <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700">
        <CalendarDays size={16} />
        Thursday · Class Teacher, 8-B
      </span>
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

export default TeacherDashboardPage;
