import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Inbox,
  Loader2,
} from "lucide-react";

/* Reusable building blocks shared by all role dashboards.
   Server-component friendly (no hooks) so pages can stay server components
   unless they need interactivity (e.g. the parent child selector). */

export const PageHeader = ({
  eyebrow,
  title,
  subtitle,
  icon: Icon,
  actions,
  children,
  className = "",
}) => (
  <section
    className={`relative overflow-hidden rounded-2xl border border-[#E8E5F6] bg-white px-5 py-6 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_24px_50px_-42px_rgba(55,48,163,0.45)] sm:px-7 sm:py-7 ${className}`}
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-indigo-50/80 blur-3xl"
    />

    <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        {Icon && (
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-[#3730A3] sm:flex">
            <Icon size={22} strokeWidth={2} />
          </span>
        )}

        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5B54B3]">
              {eyebrow}
            </p>
          )}

          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#111827] sm:text-[30px] sm:leading-tight">
            {title}
          </h1>

          {subtitle && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6B7280]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {(actions || children) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {actions ?? children}
        </div>
      )}
    </div>
  </section>
);

export const StatCard = ({
  title,
  value,
  sub,
  icon: Icon,
  color = "bg-indigo-50 text-[#3730A3]",
  className = "",
}) => (
  <div
    className={`group rounded-2xl border border-[#E8E5F6] bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_22px_45px_-38px_rgba(55,48,163,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-[#D7D2EF] hover:shadow-[0_2px_4px_rgba(17,24,39,0.04),0_26px_50px_-34px_rgba(55,48,163,0.5)] ${className}`}
  >
    <div className="flex items-start justify-between gap-3">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}
      >
        {Icon ? <Icon size={20} strokeWidth={2} /> : null}
      </div>

      <ArrowUpRight
        size={16}
        className="shrink-0 text-gray-300 transition group-hover:text-[#3730A3]/60"
        aria-hidden="true"
      />
    </div>

    <p className="mt-4 text-[13px] font-medium text-[#6B7280]">{title}</p>

    <h4 className="mt-1 text-[28px] font-semibold leading-none tracking-tight text-[#111827]">
      {value}
    </h4>

    {sub && <p className="mt-2.5 text-xs leading-relaxed text-gray-500">{sub}</p>}
  </div>
);

export const SectionCard = ({
  title,
  subtitle,
  eyebrow,
  actionLabel,
  actionHref,
  className = "",
  children,
}) => (
  <section
    className={`rounded-2xl border border-[#E8E5F6] bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_22px_45px_-38px_rgba(55,48,163,0.4)] sm:p-6 ${className}`}
  >
    {(title || subtitle || eyebrow || (actionLabel && actionHref)) && (
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5B54B3]">
              {eyebrow}
            </p>
          )}

          {title && (
            <h3 className="text-[17px] font-semibold tracking-tight text-[#111827]">
              {title}
            </h3>
          )}

          {subtitle && (
            <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">
              {subtitle}
            </p>
          )}
        </div>

        {actionLabel && actionHref && (
          <Link
            href={actionHref}
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg px-2 py-1 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50 hover:text-[#2E2A8C]"
          >
            {actionLabel}
            <ArrowRight size={14} />
          </Link>
        )}
      </div>
    )}

    {children}
  </section>
);

export const QuickActions = ({
  actions = [],
  title = "Quick Actions",
  subtitle = "Frequently used actions.",
}) => (
  <SectionCard title={title} subtitle={subtitle}>
    <div className="space-y-2">
      {actions.map((action, index) => {
        const Icon = action.icon;

        return (
          <Link
            key={action.label}
            href={action.href}
            className={
              index === 0
                ? "group flex items-center gap-3 rounded-xl bg-[#3730A3] px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(55,48,163,0.65)] transition hover:bg-[#2E2A8B]"
                : "group flex items-center gap-3 rounded-xl border border-[#E8E5F6] bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:border-[#D3CDEE] hover:bg-[#F8F7FF] hover:text-[#111827]"
            }
          >
            {Icon && (
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  index === 0
                    ? "bg-white/10 text-white"
                    : "bg-indigo-50 text-[#3730A3]"
                }`}
              >
                <Icon size={16} />
              </span>
            )}

            <span className="min-w-0 flex-1">
              <span className="block truncate">{action.label}</span>
              {action.description && (
                <span
                  className={`mt-0.5 block truncate text-xs font-normal ${
                    index === 0 ? "text-indigo-100/80" : "text-gray-400"
                  }`}
                >
                  {action.description}
                </span>
              )}
            </span>

            <ArrowRight
              size={15}
              className={`shrink-0 transition group-hover:translate-x-0.5 ${
                index === 0 ? "text-indigo-200" : "text-gray-300"
              }`}
              aria-hidden="true"
            />
          </Link>
        );
      })}
    </div>
  </SectionCard>
);

export const ActivityFeed = ({ items = [], icon: Icon = Clock }) => (
  <div className="space-y-5">
    {items.map((item, index) => (
      <div key={index} className="flex gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-[#3730A3]">
          <Icon size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold text-[#111827]">{item.title}</h4>
          {item.description && (
            <p className="mt-1 text-sm leading-relaxed text-[#6B7280]">
              {item.description}
            </p>
          )}
          <p className="mt-1.5 flex items-center gap-1 text-xs text-gray-400">
            <Clock size={12} />
            {item.time}
          </p>
        </div>
      </div>
    ))}
  </div>
);

export const ProgressRow = ({
  label,
  value,
  suffix = "%",
  barClass = "bg-[#3730A3]",
}) => (
  <div>
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="truncate font-medium text-[#6B7280]">{label}</span>
      <span className="shrink-0 font-semibold text-[#111827]">
        {value}
        {suffix}
      </span>
    </div>
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-indigo-100/70">
      <div
        className={`h-2 rounded-full transition-all duration-500 ${barClass}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  </div>
);

/* Simple CSS bar chart (no chart library needed for demo data). */
export const WeeklyBars = ({ data = [], unit = "%" }) => (
  <div>
    <div className="flex h-40 items-end gap-2.5 sm:gap-5">
      {data.map((item) => (
        <div
          key={item.label}
          className="flex min-w-0 flex-1 flex-col items-center gap-2"
        >
          <span className="text-xs font-semibold text-[#6B7280]">
            {item.value}
            {unit}
          </span>
          <div className="flex h-[120px] w-full max-w-10 items-end justify-center">
            <div
              className="w-full rounded-t-lg bg-[#3730A3] transition-all duration-500"
              style={{ height: `${Math.max(8, item.value)}%` }}
            />
          </div>
          <span className="max-w-full truncate text-xs text-gray-400">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  </div>
);

export const Badge = ({
  children,
  className = "bg-indigo-50 text-[#3730A3]",
}) => (
  <span
    className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ${className}`}
  >
    {children}
  </span>
);

export const EmptyState = ({
  icon: Icon = Inbox,
  title = "Nothing here yet",
  description,
  action,
  className = "",
}) => (
  <div
    className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8D3EF] bg-[#FCFBFF] px-5 py-10 text-center ${className}`}
  >
    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-[#3730A3]">
      <Icon size={22} />
    </span>

    <h4 className="mt-4 text-sm font-semibold text-[#111827]">{title}</h4>

    {description && (
      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#6B7280]">
        {description}
      </p>
    )}

    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const LoadingState = ({ label = "Loading..." }) => (
  <div className="flex min-h-40 flex-col items-center justify-center gap-2.5 rounded-2xl border border-indigo-50 bg-[#F8F7FF] px-5 py-10 text-sm text-[#6B7280]">
    <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
    {label}
  </div>
);

export const WelcomeSection = ({
  title,
  subtitle,
  eyebrow,
  icon,
  children,
}) => (
  <PageHeader
    eyebrow={eyebrow}
    title={title}
    subtitle={subtitle}
    icon={icon}
    actions={children}
  />
);
