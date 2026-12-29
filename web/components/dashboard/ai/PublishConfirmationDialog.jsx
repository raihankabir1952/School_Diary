"use client";

import { useEffect, useRef } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  LoaderCircle,
  Megaphone,
  X,
} from "lucide-react";

export default function PublishConfirmationDialog({
  open,
  draft,
  isPublishing = false,
  error = "",
  onCancel,
  onConfirm,
}) {
  const confirmRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isPublishing) {
        onCancel?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, isPublishing, onCancel]);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      confirmRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!open || !draft) return null;

  const handleBackdropClick = () => {
    if (!isPublishing) onCancel?.();
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Close publish confirmation"
        onClick={handleBackdropClick}
        disabled={isPublishing}
        className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm disabled:cursor-not-allowed"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-notice-title"
        aria-describedby="publish-notice-description"
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-violet-400/25 bg-[#101225] p-5 text-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/15 text-violet-300">
              <Megaphone size={19} />
            </span>
            <div>
              <h2
                id="publish-notice-title"
                className="text-base font-bold text-white"
              >
                Confirm Notice Publication
              </h2>
              <p
                id="publish-notice-description"
                className="mt-0.5 text-[11px] text-violet-300"
              >
                This notice will be published immediately.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => !isPublishing && onCancel?.()}
            disabled={isPublishing}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X size={17} />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2.5 text-[11px] leading-5 text-amber-200">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <p>
            Please review the title, category, priority and expiry date before
            publishing. Published notices are visible to the school community.
          </p>
        </div>

        <dl className="mt-4 space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Title
            </dt>
            <dd className="mt-1 break-words text-sm font-semibold text-white">
              {draft.title}
            </dd>
          </div>

          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Description
            </dt>
            <dd className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-6 text-slate-300">
              {draft.description}
            </dd>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Category
              </dt>
              <dd className="mt-1 text-xs font-semibold text-violet-300">
                {draft.category}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Priority
              </dt>
              <dd className="mt-1 text-xs font-semibold text-violet-300">
                {draft.priority}
              </dd>
            </div>
          </div>

          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Expiry Date
            </dt>
            <dd className="mt-1 text-xs text-slate-300">
              {draft.expiryDate || "No expiry date"}
            </dd>
          </div>
        </dl>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-2.5 text-xs text-red-200"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => !isPublishing && onCancel?.()}
            disabled={isPublishing}
            className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Cancel
          </button>

          <button
            ref={confirmRef}
            type="button"
            onClick={() => onConfirm?.()}
            disabled={isPublishing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-violet-950/30 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPublishing ? (
              <>
                <LoaderCircle size={15} className="animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <CheckCircle2 size={15} />
                Publish Notice
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
