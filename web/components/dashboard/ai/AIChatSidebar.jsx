"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  History,
  LoaderCircle,
  MessageSquare,
  PanelLeftClose,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { ErrorBanner } from "./States";

export default function AIChatSidebar({
  open,
  onClose,
  conversations,
  conversationId,
  isHistoryLoading,
  historyError,
  onRetryHistory,
  onNewChat,
  onOpenConversation,
  onDeleteConversation,
  deletingConversationId,
  openingConversationId,
  isLoading,
  isCreatingConversation,
}) {
  const busy = isLoading || isCreatingConversation;

  return (
    <AnimatePresence initial={false}>
      {open && (
        <>
          <motion.button
            key="ai-sidebar-backdrop"
            type="button"
            aria-label="Close chat history"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 bg-black/60 lg:hidden"
          />

          <motion.aside
            key="ai-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-y-0 left-0 z-30 flex shrink-0 flex-col overflow-hidden border-r border-white/[0.07] bg-[#101225] lg:static lg:z-auto"
            aria-label="Chat history"
          >
            <div className="flex h-full min-w-[280px] flex-col">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-5">
                <div className="flex items-center gap-2">
                  <History size={17} className="text-violet-300" />
                  <h2 className="text-sm font-bold text-white">
                    Chat History
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
                  title="Close sidebar"
                  aria-label="Close sidebar"
                >
                  <PanelLeftClose size={17} />
                </button>
              </div>

              <div className="p-3">
                <button
                  type="button"
                  onClick={onNewChat}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-gradient-to-r from-violet-600/20 to-indigo-600/20 px-4 py-3 text-sm font-semibold text-violet-200 transition hover:border-violet-400/40 hover:from-violet-600/30 hover:to-indigo-600/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isCreatingConversation ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Plus size={17} />
                  )}
                  New Chat
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 pb-4">
                <p className="mb-3 px-2 pt-2 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
                  Previous Conversations
                </p>

                {historyError && (
                  <div className="mb-3">
                    <ErrorBanner
                      message={historyError}
                      onRetry={onRetryHistory}
                    />
                  </div>
                )}

                {isHistoryLoading ? (
                  <div
                    className="space-y-2 px-1 py-2"
                    role="status"
                    aria-label="Loading chat history"
                  >
                    {Array.from({ length: 5 }).map((_, index) => (
                      <div
                        key={index}
                        className="h-11 animate-pulse rounded-xl bg-white/[0.05]"
                      />
                    ))}
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="px-3 py-8 text-center">
                    <MessageSquare
                      size={25}
                      className="mx-auto mb-3 text-slate-600"
                    />
                    <p className="text-xs text-slate-500">
                      No conversations yet.
                    </p>
                    <p className="mt-1 text-[10px] leading-4 text-slate-600">
                      Start a new chat to see it here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {conversations.map((conversation) => {
                      const id = conversation._id || conversation.id;
                      const isActive = conversationId === id;
                      const isDeleting = deletingConversationId === id;
                      const isOpening = openingConversationId === id;

                      return (
                        <div
                          key={id}
                          className={`group flex items-center gap-1 rounded-xl border transition ${
                            isActive
                              ? "border-violet-400/20 bg-violet-500/10"
                              : "border-transparent hover:bg-white/[0.04]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onOpenConversation(id)}
                            disabled={busy || Boolean(openingConversationId)}
                            className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isOpening ? (
                              <LoaderCircle
                                size={15}
                                className="shrink-0 animate-spin text-violet-300"
                              />
                            ) : (
                              <MessageSquare
                                size={15}
                                className={`shrink-0 ${
                                  isActive
                                    ? "text-violet-300"
                                    : "text-slate-500"
                                }`}
                              />
                            )}

                            <span
                              className={`truncate text-xs font-medium ${
                                isActive
                                  ? "text-violet-100"
                                  : "text-slate-400 group-hover:text-slate-200"
                              }`}
                            >
                              {conversation.title || "New Chat"}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteConversation(id)}
                            disabled={isDeleting || busy}
                            title="Delete conversation"
                            aria-label={`Delete conversation ${
                              conversation.title || "New Chat"
                            }`}
                            className="mr-2 rounded-lg p-2 text-slate-600 opacity-100 transition hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
                          >
                            {isDeleting ? (
                              <LoaderCircle
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-white/[0.07] px-4 py-4">
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                  <ShieldCheck size={13} className="text-emerald-400" />
                  <span>Private Admin Conversations</span>
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
