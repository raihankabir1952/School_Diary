"use client";

import {
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Megaphone,
  ShieldCheck,
} from "lucide-react";

const formatDateTime = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function NoticeDraftCard({
  draft,
  publishedNotice = null,
  isPublishing = false,
  onRequestPublish,
  disabled = false,
}) {
  if (!draft && !publishedNotice) return null;

  const isPublished = Boolean(publishedNotice);
  const data = publishedNotice || draft;

  return (
    <div className="mt-4 w-full min-w-[260px] rounded-xl border border-violet-400/20 bg-[#101329] p-4 sm:min-w-[380px]">
      <div className="mb-4 flex items-center gap-2">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
            isPublished
              ? "bg-emerald-500/15 text-emerald-300"
              : "bg-violet-500/15 text-violet-300"
          }`}
        >
          {isPublished ? (
            <CheckCircle2 size={18} />
          ) : (
            <Megaphone size={18} />
          )}
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-bold text-white">
            {isPublished ? "Published Notice" : "Notice Preview"}
          </h3>
          <p
            className={`text-[10px] ${
              isPublished ? "text-emerald-300" : "text-violet-300"
            }`}
          >
            {isPublished
              ? "Published to school notices"
              : "AI Generated · Awaiting Admin Approval"}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Title
          </p>
          <p className="mt-1 break-words text-sm font-semibold text-white">
            {data.title}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Description
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">
            {data.description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Category
            </p>
            <p className="mt-1 text-xs font-semibold text-violet-300">
              {data.category}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Priority
            </p>
            <p className="mt-1 text-xs font-semibold text-violet-300">
              {data.priority}
            </p>
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Expiry Date
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {data.expiryDate || "No expiry date"}
          </p>
        </div>

        {isPublished && (
          <div className="space-y-1.5 border-t border-white/[0.07] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                <ShieldCheck size={11} />
                {data.status || "PUBLISHED"}
              </span>
              {publishedNotice.noticeId && (
                <span className="text-[10px] text-slate-400">
                  ID: {publishedNotice.noticeId}
                </span>
              )}
            </div>
            {publishedNotice.publishedAt && (
              <p className="flex items-center gap-1.5 text-[10px] text-slate-400">
                <Clock3 size={11} />
                Published {formatDateTime(publishedNotice.publishedAt)}
              </p>
            )}
          </div>
        )}
      </div>

      {isPublished ? (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
          <CheckCircle2 size={16} />
          Notice Published Successfully
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onRequestPublish?.()}
          disabled={
            disabled ||
            isPublishing ||
            typeof onRequestPublish !== "function"
          }
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-xs font-bold text-white transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPublishing ? (
            <>
              <LoaderCircle size={15} className="animate-spin" />
              Publishing...
            </>
          ) : (
            <>
              <CheckCircle2 size={15} />
              Confirm & Publish Notice
            </>
          )}
        </button>
      )}
    </div>
  );
}
