
"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Send,
  UserRound,
  Plus,
  Zap,
  GraduationCap,
  CalendarCheck,
  Wallet,
  BookOpen,
  ArrowUp,
  ShieldCheck,
  LoaderCircle,
  CheckCircle2,
  Megaphone,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/ai";

const suggestions = [
  {
    title: "Student Management",
    description: "Help me manage student information",
    icon: GraduationCap,
    prompt: "How can I manage student information effectively in School Diary?",
  },
  {
    title: "Attendance Overview",
    description: "Understand attendance management",
    icon: CalendarCheck,
    prompt: "Explain how the attendance management system works.",
  },
  {
    title: "Payment Management",
    description: "Understand student fee collection",
    icon: Wallet,
    prompt: "How can I monitor student payments and outstanding fees?",
  },
  {
    title: "Academic Management",
    description: "Get help with academic operations",
    icon: BookOpen,
    prompt: "How can I manage academic years, classes, sections and subjects?",
  },
];

export default function AIAssistantPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [publishingNoticeId, setPublishingNoticeId] = useState(null);
  const [publishedNoticeIds, setPublishedNoticeIds] = useState([]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isLoading]);

  // Send Message
  const sendMessage = async (customMessage) => {
    const message = (customMessage || input).trim();

    if (!message || isLoading || publishingNoticeId) return;

    const userMessage = {
      id: Date.now(),
      role: "user",
      content: message,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        if (response.status === 401) {
          throw new Error("Your session has expired. Please log in again.");
        }

        if (response.status === 403) {
          throw new Error("Access denied. Only Admin can use this assistant.");
        }

        throw new Error(
          result.message || "Unable to generate AI response."
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: result.data.reply,
          noticeDraft:
            result.data.type === "notice_draft"
              ? result.data.noticeDraft
              : null,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content:
            error.message || "Something went wrong. Please try again.",
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  // Confirm and Publish Notice
  const handlePublishNotice = async (messageId, draft) => {
    if (!draft || publishingNoticeId !== null) return;

    const confirmed = window.confirm(
      "Are you sure you want to publish this Notice? It will become visible on the public Notice Board."
    );

    if (!confirmed) return;

    setPublishingNoticeId(messageId);

    try {
      const response = await fetch(`${API_URL}/notices/publish`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(draft),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        if (response.status === 401) {
          throw new Error("Your session has expired. Please log in again.");
        }

        if (response.status === 403) {
          throw new Error("Access denied. Only Admin can publish Notice.");
        }

        throw new Error(result.message || "Failed to publish Notice.");
      }

      setPublishedNoticeIds((prev) => [...prev, messageId]);

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: `Notice successfully published!\nNotice ID: ${result.data.noticeId}`,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: error.message || "Unable to publish Notice.",
          isError: true,
        },
      ]);
    } finally {
      setPublishingNoticeId(null);
    }
  };

  // Submit Message
  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  // New Chat
  const handleNewChat = () => {
    if (isLoading || publishingNoticeId !== null) return;

    setMessages([]);
    setInput("");
    setPublishedNoticeIds([]);
    inputRef.current?.focus();
  };

  return (
    <div className="relative min-h-[calc(100vh-2rem)] overflow-hidden rounded-2xl bg-[#090B1A] text-white">
      {/* Background Effects */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]" />
        <div className="absolute -right-32 top-1/4 h-96 w-96 rounded-full bg-indigo-600/15 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-fuchsia-600/10 blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.3) 1px, transparent 1px)",
            backgroundSize: "45px 45px",
          }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex min-h-[calc(100vh-2rem)] flex-col">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/30 bg-gradient-to-br from-violet-500/30 to-indigo-500/20">
              <Sparkles className="h-5 w-5 text-violet-300" />

              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#090B1A] bg-emerald-400" />
            </div>

            <div>
              <h1 className="text-base font-bold tracking-tight sm:text-lg">
                School Diary <span className="text-violet-400">AI</span>
              </h1>

              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <span className="text-[10px] font-medium tracking-wide text-emerald-300">
                  ONLINE · READY TO ASSIST
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleNewChat}
            disabled={isLoading || publishingNoticeId !== null}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-violet-400/40 hover:bg-violet-500/10 hover:text-white disabled:opacity-40 sm:px-4"
          >
            <Plus size={15} />
            <span className="hidden sm:inline">New Chat</span>
          </button>
        </header>

        {/* Chat Area */}
        <main className="flex flex-1 flex-col px-4 sm:px-8">
          {messages.length === 0 ? (
            /* Welcome Screen */
            <div className="flex flex-1 flex-col items-center justify-center py-12">
              {/* AI Orb */}
              <div className="relative mb-8 flex h-32 w-32 items-center justify-center">
                <motion.div
                  animate={{
                    scale: [1, 1.12, 1],
                    opacity: [0.25, 0.5, 0.25],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="absolute inset-0 rounded-full bg-violet-500/30 blur-2xl"
                />

                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 18,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="absolute inset-1 rounded-full border border-violet-400/30 border-t-violet-300"
                />

                <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-violet-300/30 bg-gradient-to-br from-[#30206D] via-[#211A50] to-[#10152F] shadow-[0_0_50px_rgba(139,92,246,0.25)]">
                  <div className="absolute inset-2 rounded-full border border-white/10" />

                  <motion.div
                    animate={{ scale: [1, 1.12, 1] }}
                    transition={{
                      duration: 2.5,
                      repeat: Infinity,
                    }}
                  >
                    <Sparkles
                      size={38}
                      className="text-violet-200 drop-shadow-[0_0_12px_rgba(196,181,253,0.8)]"
                    />
                  </motion.div>
                </div>

                <span className="absolute right-2 top-5 h-2 w-2 rounded-full bg-fuchsia-400 shadow-[0_0_12px_#e879f9]" />
                <span className="absolute bottom-5 left-1 h-2 w-2 rounded-full bg-indigo-400 shadow-[0_0_12px_#818cf8]" />
              </div>

              {/* Welcome Text */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="max-w-2xl text-center"
              >
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1.5">
                  <Zap size={12} className="text-violet-300" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-200">
                    Intelligent School Assistant
                  </span>
                </div>

                <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
                  Hello,{" "}
                  <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-indigo-300 bg-clip-text text-transparent">
                    Admin!
                  </span>
                </h2>

                <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-slate-400 sm:text-base">
                  Your intelligent school management companion.
                  Ask me anything and let&apos;s make school management
                  easier, smarter and more efficient.
                </p>
              </motion.div>

              {/* Suggestion Cards */}
              <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
                {suggestions.map((item, index) => {
                  const Icon = item.icon;

                  return (
                    <motion.button
                      key={item.title}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      onClick={() => sendMessage(item.prompt)}
                      className="group flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/30 hover:bg-violet-500/[0.08] hover:shadow-[0_10px_35px_rgba(124,58,237,0.10)]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-indigo-500/20 text-violet-300 transition group-hover:scale-110 group-hover:border-violet-400/40">
                        <Icon size={20} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-200 transition group-hover:text-white">
                          {item.title}
                        </span>

                        <span className="mt-1 block text-xs leading-5 text-slate-500">
                          {item.description}
                        </span>
                      </span>

                      <ArrowUp
                        size={15}
                        className="rotate-45 text-slate-600 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-violet-300"
                      />
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Conversation */
            <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 py-8">
              <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${
                      message.role === "user"
                        ? "flex-row-reverse"
                        : "flex-row"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        message.role === "user"
                          ? "border-indigo-400/30 bg-indigo-500/20 text-indigo-300"
                          : "border-violet-400/30 bg-gradient-to-br from-violet-500/30 to-indigo-500/20 text-violet-300"
                      }`}
                    >
                      {message.role === "user" ? (
                        <UserRound size={17} />
                      ) : (
                        <Sparkles size={17} />
                      )}
                    </div>

                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[80%] ${
                        message.role === "user"
                          ? "rounded-tr-sm border border-indigo-400/20 bg-gradient-to-br from-indigo-600/30 to-violet-600/20 text-indigo-50"
                          : message.isError
                            ? "rounded-tl-sm border border-red-400/20 bg-red-500/10 text-red-200"
                            : "rounded-tl-sm border border-white/[0.08] bg-white/[0.045] text-slate-200"
                      }`}
                    >
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {message.role === "user" ? "You" : "School Diary AI"}
                      </p>

                      <p className="whitespace-pre-wrap break-words text-sm leading-7">
                        {message.content}
                      </p>

                      {/* Notice Preview */}
                      {message.noticeDraft && (
                        <div className="mt-4 w-full min-w-[260px] rounded-xl border border-violet-400/20 bg-[#101329] p-4 sm:min-w-[380px]">
                          <div className="mb-4 flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                              <Megaphone size={18} />
                            </div>

                            <div>
                              <h3 className="text-sm font-bold text-white">
                                Notice Preview
                              </h3>
                              <p className="text-[10px] text-violet-300">
                                AI Generated · Awaiting Admin Approval
                              </p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                Title
                              </p>
                              <p className="mt-1 text-sm font-semibold text-white">
                                {message.noticeDraft.title}
                              </p>
                            </div>

                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                Description
                              </p>
                              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-300">
                                {message.noticeDraft.description}
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                  Category
                                </p>
                                <p className="mt-1 text-xs font-semibold text-violet-300">
                                  {message.noticeDraft.category}
                                </p>
                              </div>

                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                  Priority
                                </p>
                                <p className="mt-1 text-xs font-semibold text-violet-300">
                                  {message.noticeDraft.priority}
                                </p>
                              </div>
                            </div>

                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                Expiry Date
                              </p>
                              <p className="mt-1 text-xs text-slate-300">
                                {message.noticeDraft.expiryDate ||
                                  "No expiry date"}
                              </p>
                            </div>
                          </div>

                          {publishedNoticeIds.includes(message.id) ? (
                            <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
                              <CheckCircle2 size={16} />
                              Notice Published Successfully
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handlePublishNotice(
                                  message.id,
                                  message.noticeDraft
                                )
                              }
                              disabled={publishingNoticeId !== null}
                              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-xs font-bold text-white transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {publishingNoticeId === message.id ? (
                                <>
                                  <LoaderCircle
                                    size={15}
                                    className="animate-spin"
                                  />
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
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Typing Indicator */}
              {isLoading && (
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 text-violet-300">
                    <Sparkles size={17} />
                  </div>

                  <div className="flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.045] px-4 py-3">
                    <span className="text-xs text-slate-400">
                      AI is thinking
                    </span>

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
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Message Input */}
          <div className="sticky bottom-0 mx-auto w-full max-w-3xl pb-5 pt-4">
            <form
              onSubmit={handleSubmit}
              className="relative rounded-2xl border border-violet-400/20 bg-[#14162B]/90 p-2 shadow-[0_10px_50px_rgba(0,0,0,0.3)] backdrop-blur-xl transition focus-within:border-violet-400/50 focus-within:shadow-[0_0_30px_rgba(139,92,246,0.10)]"
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder="Ask School Diary AI anything..."
                rows={2}
                maxLength={4000}
                disabled={isLoading || publishingNoticeId !== null}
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
                  disabled={
                    !input.trim() ||
                    isLoading ||
                    publishingNoticeId !== null
                  }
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

            <p className="mt-3 text-center text-[10px] text-slate-600">
              School Diary AI can make mistakes. Please verify important
              information.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
