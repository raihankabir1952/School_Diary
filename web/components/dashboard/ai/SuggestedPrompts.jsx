"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUp,
  BookOpen,
  CalendarCheck,
  FileText,
  GraduationCap,
  Lightbulb,
  Search,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  COMPACT_PROMPTS,
  SUGGESTED_PROMPT_CATEGORIES,
} from "./promptLibrary";

const CATEGORY_ICONS = {
  GraduationCap,
  CalendarCheck,
  Wallet,
  BookOpen,
  FileText,
  Search,
  Lightbulb,
};

export default function SuggestedPrompts({
  variant = "welcome",
  onSelect,
  disabled = false,
}) {
  const [activeCategoryId, setActiveCategoryId] = useState(
    SUGGESTED_PROMPT_CATEGORIES[0].id
  );

  if (variant === "compact") {
    return (
      <div
        className="mb-2.5 flex gap-2 overflow-x-auto pb-1"
        aria-label="Suggested prompts"
      >
        {COMPACT_PROMPTS.map((item) => (
          <button
            key={item.prompt}
            type="button"
            onClick={() => onSelect?.(item.prompt)}
            disabled={disabled}
            title={item.prompt}
            className="group flex shrink-0 items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-violet-400/30 hover:bg-violet-500/[0.1] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="text-[9px] font-bold uppercase tracking-wider text-violet-300">
              {item.category}
            </span>
            <span className="max-w-[190px] truncate">{item.prompt}</span>
          </button>
        ))}
      </div>
    );
  }

  const activeCategory =
    SUGGESTED_PROMPT_CATEGORIES.find(
      (category) => category.id === activeCategoryId
    ) || SUGGESTED_PROMPT_CATEGORIES[0];
  const ActiveIcon = CATEGORY_ICONS[activeCategory.icon] || Sparkles;

  return (
    <section
      className="mt-8 w-full max-w-4xl"
      aria-label="Suggested prompt categories"
    >
      <div
        className="flex gap-2 overflow-x-auto pb-2"
        role="tablist"
        aria-label="Prompt categories"
      >
        {SUGGESTED_PROMPT_CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category.icon] || Sparkles;
          const isActive = category.id === activeCategory.id;

          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategoryId(category.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-semibold transition ${
                isActive
                  ? "border-violet-400/40 bg-violet-500/15 text-violet-100"
                  : "border-white/[0.07] bg-white/[0.025] text-slate-400 hover:border-violet-400/20 hover:text-slate-200"
              }`}
            >
              <Icon size={13} />
              {category.label}
            </button>
          );
        })}
      </div>

      <div className="mt-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
        <div className="mb-3 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-indigo-500/20 text-violet-300">
            <ActiveIcon size={17} />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white">
              {activeCategory.label}
            </h3>
            <p className="mt-0.5 text-xs leading-5 text-slate-400">
              {activeCategory.description}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {activeCategory.prompts.map((item, index) => (
            <motion.button
              key={`${activeCategory.id}-${item.prompt}`}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05, duration: 0.25 }}
              onClick={() => onSelect?.(item.prompt)}
              disabled={disabled}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-400/30 hover:bg-violet-500/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-200 transition group-hover:text-white">
                  {item.title}
                </span>
                <span className="mt-1 block break-words text-[11px] leading-5 text-slate-500">
                  {item.prompt}
                </span>
              </span>

              <ArrowUp
                size={15}
                className="shrink-0 rotate-45 text-slate-600 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-violet-300"
              />
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
