"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Info,
  ListChecks,
  ShieldAlert,
} from "lucide-react";

const formatValue = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  return String(value ?? "—");
};

export function MetricsBlock({ block }) {
  const items = Array.isArray(block?.items) ? block.items : [];
  if (items.length === 0) return null;

  return (
    <section
      aria-label={block.title || "Metrics"}
      className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4"
    >
      {block.title && (
        <h4 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-violet-300">
          {block.title}
        </h4>
      )}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item, index) => (
          <div
            key={`${item.label}-${index}`}
            className="min-w-0 rounded-xl border border-white/[0.07] bg-[#111428]/70 px-3 py-3"
          >
            <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {item.label}
            </p>
            <p className="mt-1 break-words text-lg font-bold leading-tight text-white">
              {formatValue(item.value)}
            </p>
            {item.hint && (
              <p className="mt-1 text-[10px] leading-4 text-slate-500">
                {item.hint}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function DataTableBlock({ block }) {
  const columns = Array.isArray(block?.columns) ? block.columns : [];
  const rows = Array.isArray(block?.rows) ? block.rows : [];

  if (columns.length === 0) return null;

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
      {block.title && (
        <h4 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-violet-300">
          {block.title}
        </h4>
      )}

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-xs text-slate-400">
          {block.emptyMessage || "No records found."}
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08]">
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className="whitespace-nowrap px-2.5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.025]"
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className="max-w-[260px] px-2.5 py-2.5 align-top text-slate-200"
                    >
                      <span className="break-words">
                        {formatValue(row?.[column.key])}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const SEVERITY_STYLES = {
  info: {
    icon: Info,
    badge: "border-sky-400/25 bg-sky-500/10 text-sky-300",
    label: "Info",
  },
  success: {
    icon: CheckCircle2,
    badge: "border-emerald-400/25 bg-emerald-500/10 text-emerald-300",
    label: "Good",
  },
  warning: {
    icon: AlertTriangle,
    badge: "border-amber-400/25 bg-amber-500/10 text-amber-300",
    label: "Attention",
  },
  danger: {
    icon: ShieldAlert,
    badge: "border-red-400/25 bg-red-500/10 text-red-300",
    label: "Urgent",
  },
};

export function InsightListBlock({ block }) {
  const items = Array.isArray(block?.items) ? block.items : [];

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
      <div className="mb-3 flex items-center gap-2">
        <ListChecks size={15} className="text-violet-300" />
        <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-violet-300">
          {block.title || "Insights"}
        </h4>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-xs text-slate-400">
          No insights are available for the current data.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((item, index) => {
            const style =
              SEVERITY_STYLES[item.severity] || SEVERITY_STYLES.info;
            const Icon = style.icon;
            const content = (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${style.badge}`}
                    >
                      <Icon size={13} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-5 text-white">
                        {item.title}
                      </p>
                      {item.metric && (
                        <p className="mt-0.5 text-[11px] font-semibold text-violet-300">
                          {item.metric}
                        </p>
                      )}
                    </div>
                  </div>

                  {item.link && (
                    <ArrowUpRight
                      size={14}
                      className="mt-1 shrink-0 text-slate-500 transition group-hover:text-violet-300"
                    />
                  )}
                </div>

                <p className="mt-2 pl-8 text-xs leading-5 text-slate-400">
                  {item.description}
                </p>

                <span
                  className={`ml-8 mt-2 inline-flex rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${style.badge}`}
                >
                  {style.label}
                </span>
              </>
            );

            return item.link ? (
              <Link
                key={`${item.title}-${index}`}
                href={item.link}
                className="group block rounded-xl border border-white/[0.07] bg-[#111428]/70 p-3 transition hover:border-violet-400/30 hover:bg-violet-500/[0.06]"
              >
                {content}
              </Link>
            ) : (
              <div
                key={`${item.title}-${index}`}
                className="rounded-xl border border-white/[0.07] bg-[#111428]/70 p-3"
              >
                {content}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
