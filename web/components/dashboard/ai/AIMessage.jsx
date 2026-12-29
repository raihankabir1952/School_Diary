"use client";

import { motion } from "framer-motion";
import { Sparkles, UserRound } from "lucide-react";
import NoticeDraftCard from "./NoticeDraftCard";
import StructuredBlocks from "./StructuredBlocks";

export default function AIMessage({
  message,
  onRequestPublish,
  publishingMessageId,
  publishDisabled = false,
}) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
          isUser
            ? "border-indigo-400/30 bg-indigo-500/20 text-indigo-300"
            : "border-violet-400/30 bg-gradient-to-br from-violet-500/30 to-indigo-500/20 text-violet-300"
        }`}
      >
        {isUser ? <UserRound size={17} /> : <Sparkles size={17} />}
      </div>

      <div
        className={`min-w-0 rounded-2xl px-4 py-3 ${
          isUser
            ? "max-w-[85%] rounded-tr-sm border border-indigo-400/20 bg-gradient-to-br from-indigo-600/30 to-violet-600/20 text-indigo-50 sm:max-w-[80%]"
            : message.isError
              ? "flex-1 rounded-tl-sm border border-red-400/20 bg-red-500/10 text-red-200"
              : "flex-1 rounded-tl-sm border border-white/[0.08] bg-white/[0.045] text-slate-200"
        }`}
      >
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {isUser ? "You" : "School Diary AI"}
        </p>

        {message.content ? (
          <p className="whitespace-pre-wrap break-words text-sm leading-7">
            {message.content}
          </p>
        ) : null}

        {!isUser && (
          <StructuredBlocks blocks={message.blocks} />
        )}

        {!isUser && message.noticeDraft && (
          <NoticeDraftCard
            draft={message.noticeDraft}
            publishedNotice={message.publishedNotice || null}
            isPublishing={publishingMessageId === message.id}
            onRequestPublish={() => onRequestPublish?.(message)}
            disabled={publishDisabled}
          />
        )}
      </div>
    </motion.div>
  );
}
