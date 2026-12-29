"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Bell,
  CalendarDays,
  GraduationCap,
  School,
  Search,
  UserRound,
} from "lucide-react";

const ENTITY_ICONS = {
  students: GraduationCap,
  teachers: UserRound,
  notices: Bell,
  classes: School,
  subjects: BookOpen,
  exams: CalendarDays,
  routines: CalendarDays,
};

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function HighlightText({ text, query }) {
  const value = String(text ?? "");
  const cleanQuery = String(query || "").trim();

  if (!cleanQuery) return value;

  let regex;

  try {
    regex = new RegExp(`(${escapeRegex(cleanQuery)})`, "ig");
  } catch {
    return value;
  }

  const parts = value.split(regex);

  return parts.map((part, index) =>
    part.toLowerCase() === cleanQuery.toLowerCase() ? (
      <mark
        key={`${part}-${index}`}
        className="rounded bg-violet-400/25 px-0.5 text-violet-100"
      >
        {part}
      </mark>
    ) : (
      <span key={`${part}-${index}`}>{part}</span>
    )
  );
}

export default function SmartSearchResults({ block }) {
  const groups = Array.isArray(block?.groups) ? block.groups : [];
  const query = block?.query || "";

  if (groups.length === 0) {
    return (
      <section className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
        <div className="mb-3 flex items-center gap-2">
          <Search size={15} className="text-violet-300" />
          <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-violet-300">
            Search Results
          </h4>
        </div>
        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-xs text-slate-400">
          No matching records found
          {query ? (
            <>
              {" "}
              for <span className="font-semibold text-slate-200">{query}</span>
            </>
          ) : null}
          .
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
      <div className="mb-3 flex items-center gap-2">
        <Search size={15} className="text-violet-300" />
        <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-violet-300">
          Search Results
        </h4>
        {query && (
          <span className="ml-auto max-w-[55%] truncate rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-300">
            {query}
          </span>
        )}
      </div>

      <div className="space-y-4">
        {groups.map((group) => {
          const Icon = ENTITY_ICONS[group.entity] || Search;

          return (
            <div key={group.entity}>
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Icon size={12} className="text-violet-300" />
                {group.label}
                <span className="ml-1 rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-slate-400">
                  {group.items.length}
                </span>
              </p>

              <ul className="space-y-1.5">
                {group.items.map((item, index) => {
                  const content = (
                    <>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-100">
                          <HighlightText text={item.label} query={query} />
                        </p>
                        {item.subtitle && (
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">
                            <HighlightText text={item.subtitle} query={query} />
                          </p>
                        )}
                      </div>

                      {item.route && (
                        <ArrowUpRight
                          size={14}
                          className="shrink-0 text-slate-500 transition group-hover:text-violet-300"
                        />
                      )}
                    </>
                  );

                  return (
                    <li key={`${item.id || item.label}-${index}`}>
                      {item.route ? (
                        <Link
                          href={item.route}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#111428]/70 px-3 py-2.5 transition hover:border-violet-400/30 hover:bg-violet-500/[0.06]"
                        >
                          {content}
                        </Link>
                      ) : (
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#111428]/70 px-3 py-2.5">
                          {content}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
