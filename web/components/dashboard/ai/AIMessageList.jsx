"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import AIMessage from "./AIMessage";

export default function AIMessageList({
  messages,
  isLoading,
  onRequestPublish,
  publishingMessageId,
  publishDisabled = false,
}) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 py-8">
      <AnimatePresence initial={false}>
        {messages.map((message) => (
          <AIMessage
            key={message.id}
            message={message}
            onRequestPublish={onRequestPublish}
            publishingMessageId={publishingMessageId}
            publishDisabled={publishDisabled}
          />
        ))}
      </AnimatePresence>

      {isLoading && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3"
          role="status"
          aria-label="AI is thinking"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 text-violet-300">
            <Sparkles size={17} />
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.045] px-4 py-3">
            <span className="text-xs text-slate-400">AI is thinking</span>

            <span className="flex gap-1">
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{
                    duration: 1,
                    repeat: Infinity,
                    delay: dot * 0.2,
                  }}
                  className="h-1.5 w-1.5 rounded-full bg-violet-400"
                />
              ))}
            </span>
          </div>
        </motion.div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
}
