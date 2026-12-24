import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock } from "lucide-react";

/* Reusable building blocks shared by all role dashboards.
   Server-component friendly (no hooks) so pages can stay server components
   unless they need interactivity (e.g. the parent child selector). */

export const StatCard = ({ title, value, sub, icon: Icon, color }) => (
  <div className="rounded-2xl border border-indigo-50 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
    <div className="flex items-center justify-between">
      <div className={`rounded-xl p-3 ${color}`}>
        <Icon size={23} />
      </div>
      <ArrowUpRight size={19} className="text-gray-400" />
    </div>
    <p className="mt-5 text-sm font-medium text-gray-500">{title}</p>
    <h4 className="mt-1 text-2xl font-bold text-[#1F2937]">{value}</h4>
    <p className="mt-2 text-xs text-gray-400">{sub}</p>
  </div>
);

export const SectionCard = ({
  title,
  subtitle,
  actionLabel,
  actionHref,
  className = "",
  children,
}) => (
  <div
    className={`rounded-2xl border border-indigo-50 bg-white p-6 shadow-sm ${className}`}
  >
    <div className="mb-6 flex items-center justify-between gap-3">
      <div>
        <h3 className="text-lg font-bold text-[#1F2937]">{title}</h3>
        {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-[#3730A3] hover:underline"
        >
          {actionLabel}
          <ArrowRight size={15} />
        </Link>
      )}
    </div>
    {children}
  </div>
);

export const QuickActions = ({ actions }) => (
  <SectionCard
    title="Quick Actions"
    subtitle="Frequently used actions."
  >
    <div className="space-y-3">
      {actions.map((action, index) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.label}
            href={action.href}
            className={
              index === 0
                ? "flex items-center gap-3 rounded-xl bg-[#3730A3] px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800"
                : "flex items-center gap-3 rounded-xl border border-indigo-100 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-indigo-50"
            }
          >
            <Icon size={18} className="shrink-0" />
            <span className="min-w-0">
              <span className="block truncate">{action.label}</span>
              {action.description && (
                <span
                  className={`block text-xs font-normal ${
                    index === 0 ? "text-indigo-200" : "text-gray-400"
                  }`}
                >
                  {action.description}
                </span>
              )}
            </span>
          </Link>
        );
      })}
    </div>
  </SectionCard>
);

export const ActivityFeed = ({ items, icon: Icon = Clock }) => (
  <div className="space-y-6">
    {items.map((item, index) => (
      <div key={index} className="flex gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3]">
          <Icon size={19} />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold text-gray-800">{item.title}</h4>
          {item.description && (
            <p className="mt-1 text-sm text-gray-500">{item.description}</p>
          )}
          <p className="mt-2 flex items-center gap-1 text-xs text-gray-400">
            <Clock size={13} />
            {item.time}
          </p>
        </div>
      </div>
    ))}
  </div>
);

export const ProgressRow = ({ label, value, suffix = "%", barClass = "bg-[#3730A3]" }) => (
  <div>
    <div className="flex items-center justify-between text-sm">
      <span className="font-medium text-gray-600">{label}</span>
      <span className="font-semibold text-[#1F2937]">
        {value}
        {suffix}
      </span>
    </div>
    <div className="mt-2 h-2.5 rounded-full bg-indigo-50">
      <div
        className={`h-2.5 rounded-full ${barClass}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  </div>
);

/* Simple CSS bar chart (no chart library needed for demo data). */
export const WeeklyBars = ({ data, unit = "%" }) => (
  <div>
    <div className="flex h-40 items-end gap-3 sm:gap-5">
      {data.map((item) => (
        <div
          key={item.label}
          className="flex flex-1 flex-col items-center gap-2"
        >
          <span className="text-xs font-semibold text-gray-500">
            {item.value}
            {unit}
          </span>
          <div
            className="w-full max-w-12 rounded-t-xl bg-gradient-to-t from-[#3730A3] to-[#38BDF8]"
            style={{ height: `${Math.max(8, item.value)}%` }}
          />
          <span className="text-xs text-gray-400">{item.label}</span>
        </div>
      ))}
    </div>
  </div>
);

export const Badge = ({ children, className = "bg-indigo-50 text-[#3730A3]" }) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}
  >
    {children}
  </span>
);

export const WelcomeSection = ({ title, subtitle, children }) => (
  <section className="flex flex-wrap items-start justify-between gap-4">
    <div>
      <h2 className="text-2xl font-bold text-[#1F2937] sm:text-3xl">{title}</h2>
      <p className="mt-2 text-sm text-gray-500 sm:text-base">{subtitle}</p>
    </div>
    {children}
  </section>
);
