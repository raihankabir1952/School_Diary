
"use client";

import Link from "next/link";
import {
  Trophy,
  CalendarClock,
  CheckCircle2,
  Plus,
  ArrowRight,
  CalendarDays,
} from "lucide-react";
import {
  StatCard,
  SectionCard,
  WelcomeSection,
} from "@/components/dashboard/widgets";

const CoordinatorDashboardPage = () => {
  return (
    <div className="space-y-6">
      <WelcomeSection
        title="Welcome to Activity Dashboard!"
        subtitle="Manage and organize your school's activities from here."
      >
        <Link
          href="/coordinator-dashboard/activities/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800"
        >
          <Plus size={17} />
          Create Activity
        </Link>
      </WelcomeSection>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Activities"
          value="0"
          sub="All school activities"
          icon={Trophy}
          color="bg-indigo-100 text-[#3730A3]"
        />

        <StatCard
          title="Upcoming Activities"
          value="0"
          sub="Scheduled activities"
          icon={CalendarClock}
          color="bg-amber-100 text-amber-600"
        />

        <StatCard
          title="Completed Activities"
          value="0"
          sub="Successfully completed"
          icon={CheckCircle2}
          color="bg-emerald-100 text-emerald-600"
        />
      </section>

      {/* Activity Management */}
      <SectionCard
        title="Activity Management"
        subtitle="Create and manage your school's activities."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/coordinator-dashboard/activities/create"
            className="group flex items-center gap-4 rounded-xl border border-indigo-100 bg-[#F8F7FF] p-5 transition hover:border-[#3730A3] hover:shadow-sm"
          >
            <div className="rounded-xl bg-indigo-100 p-3 text-[#3730A3]">
              <Plus size={24} />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-[#1F2937]">
                Create Activity
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-500">
                Plan a new school activity.
              </p>
            </div>

            <ArrowRight
              size={18}
              className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#3730A3]"
            />
          </Link>

          <Link
            href="/coordinator-dashboard/activities/manage"
            className="group flex items-center gap-4 rounded-xl border border-indigo-100 bg-[#F8F7FF] p-5 transition hover:border-[#3730A3] hover:shadow-sm"
          >
            <div className="rounded-xl bg-amber-100 p-3 text-amber-600">
              <CalendarDays size={24} />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-[#1F2937]">
                Manage Activities
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-500">
                View and update existing activities.
              </p>
            </div>

            <ArrowRight
              size={18}
              className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#3730A3]"
            />
          </Link>
        </div>
      </SectionCard>
    </div>
  );
};

export default CoordinatorDashboardPage;
