
import Link from "next/link";
import {
  Users,
  GraduationCap,
  School,
  BookOpen,
  ClipboardCheck,
  CalendarDays,
  Activity,
  ArrowUpRight,
  Clock,
} from "lucide-react";

const statistics = [
  {
    title: "Total Students",
    value: "1,250",
    icon: GraduationCap,
    color: "bg-indigo-100 text-indigo-600",
    change: "+12% from last month",
  },
  {
    title: "Total Teachers",
    value: "85",
    icon: School,
    color: "bg-sky-100 text-sky-600",
    change: "+5 new teachers",
  },
  {
    title: "Total Parents",
    value: "980",
    icon: Users,
    color: "bg-amber-100 text-amber-600",
    change: "+8% from last month",
  },
  {
    title: "Total Classes",
    value: "32",
    icon: BookOpen,
    color: "bg-purple-100 text-purple-600",
    change: "Across all grades",
  },
  {
    title: "Today's Attendance",
    value: "94.5%",
    icon: ClipboardCheck,
    color: "bg-emerald-100 text-emerald-600",
    change: "1,181 students present",
  },
  {
    title: "Pending Leaves",
    value: "18",
    icon: CalendarDays,
    color: "bg-orange-100 text-orange-600",
    change: "Need your attention",
  },
  {
    title: "Total Activities",
    value: "24",
    icon: Activity,
    color: "bg-pink-100 text-pink-600",
    change: "6 upcoming activities",
  },
];

const recentActivities = [
  {
    title: "New student registered",
    description: "A new student account was created.",
    time: "10 minutes ago",
  },
  {
    title: "Leave application submitted",
    description: "A student submitted a leave application.",
    time: "30 minutes ago",
  },
  {
    title: "New diary published",
    description: "Class 8 diary entry was published.",
    time: "1 hour ago",
  },
  {
    title: "New activity created",
    description: "Annual Sports Day activity was created.",
    time: "2 hours ago",
  },
];

const DashboardPage = () => {
  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Welcome back, Administrator!
        </h2>

        <p className="mt-2 text-sm text-gray-500 sm:text-base">
          Here&apos;s what&apos;s happening in your school today.
        </p>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-5">
          <h3 className="text-lg font-bold text-gray-900">
            School Overview
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            A quick overview of your school statistics.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="rounded-2xl border border-indigo-50 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className={`rounded-xl p-3 ${item.color}`}>
                    <Icon size={23} />
                  </div>

                  <ArrowUpRight
                    size={19}
                    className="text-gray-400"
                  />
                </div>

                <p className="mt-5 text-sm font-medium text-gray-500">
                  {item.title}
                </p>

                <h4 className="mt-1 text-2xl font-bold text-gray-900">
                  {item.value}
                </h4>

                <p className="mt-2 text-xs text-gray-400">
                  {item.change}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Activities */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-indigo-50 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Recent Activities
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Latest updates from your school.
              </p>
            </div>

            <button className="text-sm font-semibold text-[#3730A3] hover:underline">
              View All
            </button>
          </div>

          <div className="space-y-6">
            {recentActivities.map((activity, index) => (
              <div key={index} className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3]">
                  <Activity size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-semibold text-gray-800">
                    {activity.title}
                  </h4>

                  <p className="mt-1 text-sm text-gray-500">
                    {activity.description}
                  </p>

                  <p className="mt-2 flex items-center gap-1 text-xs text-gray-400">
                    <Clock size={13} />
                    {activity.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-2xl border border-indigo-50 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900">
            Quick Actions
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Frequently used actions.
          </p>

          <div className="mt-6 space-y-3">
            <Link
              href="/dashboard/students/add"
              className="block w-full rounded-xl bg-[#3730A3] px-4 py-3 text-left text-sm font-semibold text-white transition hover:bg-indigo-800"
            >
              + Add New Student
            </Link>

            <button className="w-full rounded-xl border border-indigo-100 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-indigo-50">
              + Add New Teacher
            </button>

            <button className="w-full rounded-xl border border-indigo-100 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-indigo-50">
              + Create Notice
            </button>

            <button className="w-full rounded-xl border border-indigo-100 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-indigo-50">
              + Create Activity
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;
