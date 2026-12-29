"use client";

import {
  AlertCircle,
  Inbox,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

export function LoadingSkeleton({ rows = 4 }) {
  return (
    <div
      className="space-y-4 py-8"
      role="status"
      aria-label="Loading AI Assistant"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className={`flex gap-3 ${
            index % 2 === 0 ? "justify-start" : "flex-row-reverse"
          }`}
        >
          <div className="h-9 w-9 shrink-0 animate-pulse rounded-xl bg-white/[0.06]" />
          <div
            className={`h-16 animate-pulse rounded-2xl bg-white/[0.05] ${
              index % 2 === 0 ? "w-2/3" : "w-1/2"
            }`}
          />
        </div>
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/25 bg-red-500/10 px-3.5 py-3 text-xs text-red-200"
    >
      <span className="flex min-w-0 items-center gap-2">
        <AlertCircle size={15} className="shrink-0 text-red-300" />
        <span className="break-words">{message}</span>
      </span>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-red-400/25 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-100 transition hover:bg-red-500/20"
        >
          <RefreshCw size={12} />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title = "Nothing here yet",
  description = "",
}) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center">
      <Icon size={22} className="mx-auto mb-2 text-slate-600" />
      <p className="text-sm font-semibold text-slate-300">{title}</p>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

export function AdminAccessRequired() {
  return (
    <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-white/[0.06] bg-[#0B0D1B] p-6 text-white shadow-2xl">
      <div className="max-w-md text-center">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-400/25 bg-red-500/10 text-red-300">
          <ShieldAlert size={26} />
        </span>
        <h1 className="text-xl font-bold">Admin access required</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          The AI Assistant is available only to school administrators. Sign in
          with an administrator account to continue.
        </p>
      </div>
    </div>
  );
}

export function AuthLoadingState() {
  return (
    <div
      className="flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-2xl border border-white/[0.06] bg-[#0B0D1B] text-white"
      role="status"
    >
      <LoaderCircle size={22} className="animate-spin text-violet-300" />
      <p className="text-xs text-slate-400">Verifying admin access...</p>
    </div>
  );
}
