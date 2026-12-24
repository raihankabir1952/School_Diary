import {
  CalendarDays,
  ClipboardCheck,
  ListTodo,
  NotebookPen,
  BookOpen,
  Trophy,
  Bell,
  CalendarPlus,
  FileText,
  MapPin,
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
  { title: "Today's Classes", value: "6", sub: "Next class: Science at 10:00 AM", icon: CalendarDays, color: "bg-indigo-100 text-[#3730A3]" },
  { title: "Total Attendance", value: "96%", sub: "118 of 123 school days present", icon: ClipboardCheck, color: "bg-emerald-100 text-emerald-600" },
  { title: "Pending Homework", value: "3", sub: "2 due tomorrow", icon: ListTodo, color: "bg-amber-100 text-amber-600" },
  { title: "Diary Updates This Week", value: "12", sub: "From your teachers", icon: NotebookPen, color: "bg-sky-100 text-sky-600" },
];

const todayClasses = [
  { time: "08:00 – 08:45", subject: "Mathematics", teacher: "Ms. Sarah Rahman · Room 304" },
  { time: "09:00 – 09:45", subject: "English", teacher: "Ms. Nusrat Jahan · Room 304" },
  { time: "10:00 – 10:45", subject: "Science", teacher: "Mr. Arif Chowdhury · Science Lab" },
  { time: "11:15 – 12:00", subject: "Bangla", teacher: "Ms. Rina Akter · Room 304" },
  { time: "12:15 – 13:00", subject: "Social Science", teacher: "Mr. Kamal Hossain · Room 304" },
];

const diaryUpdates = [
  { title: "Mathematics — Chapter 5: Algebra", description: "Homework: Exercise 5.2, Q 1–10 · due tomorrow", time: "Today, 9:05 AM" },
  { title: "English — Essay Writing", description: "Write a 200-word essay on 'My School'.", time: "Today, 8:30 AM" },
  { title: "Science — Photosynthesis Diagram", description: "Draw and label the diagram in your notebook.", time: "Yesterday" },
];

const upcomingActivities = [
  { title: "Annual Sports Day", description: "Friday · School Playground", time: "In 2 days" },
  { title: "Science Fair", description: "Next Monday · Main Hall", time: "In 5 days" },
  { title: "Art Competition", description: "Next Wednesday · Art Room", time: "In 7 days" },
];

const notifications = [
  { title: "New diary entry published", description: "Mathematics diary was updated by Ms. Sarah.", time: "1 hour ago" },
  { title: "Sports Day reminder", description: "Bring your sports kit on Friday.", time: "3 hours ago" },
  { title: "Homework reminder", description: "English essay is due tomorrow.", time: "Yesterday" },
];

const weeklyAttendance = [
  { label: "Sun", value: 100 },
  { label: "Mon", value: 100 },
  { label: "Tue", value: 100 },
  { label: "Wed", value: 100 },
  { label: "Thu", value: 100 },
];

const StudentDashboardPage = () => (
  <div className="space-y-8">
    <WelcomeSection
      title="Welcome back, Ayaan!"
      subtitle="Here's your school day at a glance."
    >
      <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
        <BookOpen size={16} />
        Class 8-B · Roll 12
      </span>
    </WelcomeSection>

    <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {statistics.map((item) => (
        <StatCard key={item.title} {...item} />
      ))}
    </section>

    <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <SectionCard
        title="Today's Classes"
        subtitle="Your lessons for today."
        actionLabel="View Diary"
        actionHref="/student-dashboard/diary"
        className="xl:col-span-2"
      >
        <div className="space-y-4">
          {todayClasses.map((lesson, index) => (
            <div
              key={index}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3 sm:flex-nowrap"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#3730A3] shadow-sm">
                <BookOpen size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1F2937]">{lesson.subject}</p>
                <p className="text-xs text-gray-500">
                  {lesson.time} · {lesson.teacher}
                </p>
              </div>
              {index === 0 && (
                <Badge className="bg-emerald-100 text-emerald-700">Completed</Badge>
              )}
              {index === 2 && <Badge className="bg-amber-100 text-amber-700">Next</Badge>}
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="My Attendance" subtitle="Your attendance this week.">
        <div className="space-y-5">
          <ProgressRow label="This term" value={96} barClass="bg-[#3730A3]" />
          <ProgressRow label="Homework submitted" value={88} barClass="bg-[#38BDF8]" />
        </div>
        <div className="mt-8">
          <p className="mb-4 text-sm font-semibold text-[#1F2937]">This week</p>
          <WeeklyBars data={weeklyAttendance} />
          <p className="mt-3 text-xs text-gray-400">Present every day this week. Keep it up!</p>
        </div>
      </SectionCard>
    </section>

    <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <SectionCard title="Recent Diary Updates" subtitle="New updates from your teachers." className="xl:col-span-2">
        <div className="space-y-6">
          {diaryUpdates.map((entry, index) => (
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
          { label: "View Diary", description: "See today's diary entries", href: "/student-dashboard/diary", icon: NotebookPen },
          { label: "View Attendance", description: "Check your attendance record", href: "/student-dashboard/attendance", icon: ClipboardCheck },
          { label: "Apply for Leave", description: "Submit a leave application", href: "/student-dashboard/leaves", icon: CalendarPlus },
        ]}
      />
    </section>

    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
      <SectionCard title="Upcoming Activities" subtitle="What's coming up at school.">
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

      <SectionCard title="Recent Notifications" subtitle="Latest updates for you.">
        <ActivityFeed items={notifications} icon={Bell} />
      </SectionCard>

      <SectionCard title="Pending Homework" subtitle="Don't forget these tasks." className="lg:col-span-2 xl:col-span-1">
        <div className="space-y-4">
          {[
            { title: "Mathematics — Exercise 5.2, Q 1–10", due: "Due tomorrow" },
            { title: "English — Essay: My School", due: "Due tomorrow" },
            { title: "Science — Photosynthesis diagram", due: "Due Friday" },
          ].map((task, index) => (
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
    </section>
  </div>
);

export default StudentDashboardPage;
