import {
  Trophy,
  CalendarClock,
  CheckCircle2,
  Megaphone,
  CalendarPlus,
  ListChecks,
  Activity,
  MapPin,
  Users,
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
  { title: "Total Activities", value: "24", sub: "This academic year", icon: Trophy, color: "bg-indigo-100 text-[#3730A3]" },
  { title: "Upcoming Activities", value: "6", sub: "Next: Annual Sports Day", icon: CalendarClock, color: "bg-amber-100 text-amber-600" },
  { title: "Completed Activities", value: "18", sub: "75% of planned activities", icon: CheckCircle2, color: "bg-emerald-100 text-emerald-600" },
  { title: "Published Notices", value: "12", sub: "3 published this month", icon: Megaphone, color: "bg-sky-100 text-sky-600" },
];

const upcoming = [
  { title: "Annual Sports Day", meta: "Friday · School Playground", participants: "All classes", badge: "In 2 days" },
  { title: "Science Fair 2026", meta: "Next Monday · Main Hall", participants: "Classes 6–10", badge: "In 5 days" },
  { title: "Art & Craft Exhibition", meta: "Next Wednesday · Art Room", participants: "Classes 1–8", badge: "In 7 days" },
  { title: "Inter-Class Football Final", meta: "In 2 weeks · Sports Ground", participants: "Classes 8–10", badge: "In 14 days" },
];

const recentActivities = [
  { title: "Notice published", description: "Sports Day schedule notice was published.", time: "2 hours ago" },
  { title: "New activity created", description: "Science Fair 2026 activity was created.", time: "Yesterday" },
  { title: "Activity completed", description: "Cultural Fest concluded with prize distribution.", time: "3 days ago" },
  { title: "Participants updated", description: "Team lists for Sports Day were updated.", time: "4 days ago" },
];

const byMonth = [
  { label: "Jan", value: 3 },
  { label: "Feb", value: 5 },
  { label: "Mar", value: 4 },
  { label: "Apr", value: 6 },
  { label: "May", value: 4 },
  { label: "Jun", value: 2 },
];

const CoordinatorDashboardPage = () => (
  <div className="space-y-8">
    <WelcomeSection
      title="Welcome back, Tanvir Hasan!"
      subtitle="Here's what's happening with school activities."
    >
      <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700">
        <Trophy size={16} />
        6 upcoming activities
      </span>
    </WelcomeSection>

    <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {statistics.map((item) => (
        <StatCard key={item.title} {...item} />
      ))}
    </section>

    <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <SectionCard
        title="Upcoming Activities"
        subtitle="Activities scheduled next (demo)."
        actionLabel="View All"
        actionHref="/coordinator-dashboard/activities"
        className="xl:col-span-2"
      >
        <div className="space-y-4">
          {upcoming.map((activity, index) => (
            <div
              key={index}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3 sm:flex-nowrap"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#3730A3] shadow-sm">
                <Trophy size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1F2937]">{activity.title}</p>
                <p className="flex flex-wrap items-center gap-x-3 text-xs text-gray-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} /> {activity.meta}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users size={12} /> {activity.participants}
                  </span>
                </p>
              </div>
              <Badge className="bg-amber-100 text-amber-700">{activity.badge}</Badge>
            </div>
          ))}
        </div>
      </SectionCard>

      <QuickActions
        actions={[
          { label: "Create Activity", description: "Plan a new school activity", href: "/coordinator-dashboard/activities/create", icon: CalendarPlus },
          { label: "Manage Activities", description: "Edit upcoming activities", href: "/coordinator-dashboard/activities/manage", icon: ListChecks },
          { label: "Publish Notice", description: "Post a notice for students", href: "/coordinator-dashboard/notices", icon: Megaphone },
        ]}
      />
    </section>

    <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <SectionCard title="Activities This Year" subtitle="Activities per month (demo)." className="xl:col-span-2">
        <WeeklyBars data={byMonth} unit="" />
        <p className="mt-4 text-xs text-gray-400">
          Peak season was April with 6 activities, including the Cultural Fest.
        </p>
      </SectionCard>

      <SectionCard title="Activities by Category" subtitle="Distribution of planned activities.">
        <div className="space-y-5">
          <ProgressRow label="Sports" value={38} barClass="bg-[#3730A3]" />
          <ProgressRow label="Cultural" value={29} barClass="bg-[#38BDF8]" />
          <ProgressRow label="Academic / Science" value={21} barClass="bg-[#F59E0B]" />
          <ProgressRow label="Others" value={12} barClass="bg-emerald-500" />
        </div>
      </SectionCard>
    </section>

    <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <SectionCard title="Recent Activities" subtitle="Your latest activity updates." className="xl:col-span-2">
        <ActivityFeed items={recentActivities} icon={Activity} />
      </SectionCard>

      <SectionCard title="Published Notices" subtitle="Recently published notices.">
        <div className="space-y-4">
          {[
            { title: "Annual Sports Day — Schedule", time: "Today" },
            { title: "Science Fair registration open", time: "Yesterday" },
            { title: "Cultural Fest winners announced", time: "3 days ago" },
          ].map((notice, index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#3730A3] shadow-sm">
                <Megaphone size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-700">{notice.title}</p>
                <p className="text-xs text-gray-400">{notice.time}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </section>
  </div>
);

export default CoordinatorDashboardPage;
