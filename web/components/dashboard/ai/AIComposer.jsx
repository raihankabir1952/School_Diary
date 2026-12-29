"use client";

import { LoaderCircle, Send, ShieldCheck } from "lucide-react";

export default function AIComposer({
  value,
  onChange,
  onSubmit,
  isLoading,
  disabled = false,
  inputRef,
}) {
  const blocked = isLoading || disabled;

  return (
    <form
      onSubmit={onSubmit}
      className="relative rounded-2xl border border-violet-400/20 bg-[#14162B]/90 p-2 shadow-[0_10px_50px_rgba(0,0,0,0.3)] backdrop-blur-xl transition focus-within:border-violet-400/50 focus-within:shadow-[0_0_30px_rgba(139,92,246,0.10)]"
    >
      <textarea
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        placeholder="Ask School Diary AI anything..."
        rows={2}
        maxLength={4000}
        disabled={blocked}
        aria-label="Message School Diary AI"
        className="max-h-32 min-h-[55px] w-full resize-none bg-transparent px-3 py-3 text-sm leading-6 text-white outline-none placeholder:text-slate-500 disabled:opacity-50"
      />

      <div className="flex items-center justify-between border-t border-white/[0.06] px-2 pt-2">
        <div className="flex items-center gap-2 text-[10px] text-slate-500">
          <ShieldCheck size={13} className="text-emerald-400" />
          <span>Admin secure session</span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">
            Shift + Enter for new line
          </span>
        </div>

        <button
          type="submit"
          disabled={!value.trim() || blocked}
          className="flex h-9 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 text-xs font-bold text-white shadow-lg shadow-violet-950/30 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isLoading ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : (
            <Send size={15} />
          )}

          <span className="hidden sm:inline">Send</span>
        </button>
      </div>
    </form>
  );
}
