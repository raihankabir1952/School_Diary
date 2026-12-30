"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  LoaderCircle,
  PanelLeftOpen,
  Plus,
  Sparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";
import AIChatSidebar from "@/components/dashboard/ai/AIChatSidebar";
import AIComposer from "@/components/dashboard/ai/AIComposer";
import AIMessageList from "@/components/dashboard/ai/AIMessageList";
import PublishConfirmationDialog from "@/components/dashboard/ai/PublishConfirmationDialog";
import SuggestedPrompts from "@/components/dashboard/ai/SuggestedPrompts";
import {
  AdminAccessRequired,
  AuthLoadingState,
  ErrorBanner,
  LoadingSkeleton,
} from "@/components/dashboard/ai/States";

const API_BASE_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL || "" : "";
const AI_API_URL = `${API_BASE_URL}/api/ai`;

const parseResponse = async (response) => {
  let result = null;

  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    throw new Error(
      result?.message || "Request failed. Please try again."
    );
  }

  return result || {};
};

const requestNewConversation = async () => {
  const response = await fetch(`${AI_API_URL}/conversations`, {
    method: "POST",
    credentials: "include",
  });

  const result = await parseResponse(response);
  const conversation = result.data?.conversation || result.data;
  const id = conversation?._id || conversation?.id;

  if (!id) {
    throw new Error("Conversation ID was not returned.");
  }

  return { ...conversation, _id: id };
};

const formatMessages = (savedMessages = []) =>
  (Array.isArray(savedMessages) ? savedMessages : []).map(
    (message, index) => ({
      id:
        message.messageId ||
        message._id ||
        `${message.createdAt || "message"}-${index}`,
      serverMessageId: message.messageId || null,
      role: message.role,
      content: message.content || "",
      noticeDraft: message.noticeDraft || null,
      blocks: Array.isArray(message.blocks) ? message.blocks : [],
      report: message.report || null,
      toolSummary: Array.isArray(message.toolSummary)
        ? message.toolSummary
        : [],
      publishedNotice: message.publishedNotice || null,
      createdAt: message.createdAt || null,
      isError: false,
    })
  );

export default function AIAssistantPage() {
  const { data: session, isPending } = authClient.useSession();
  const isAdmin = session?.user?.userRole === "ADMIN";

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);

  const [isCreatingConversation, setIsCreatingConversation] =
    useState(false);
  const [openingConversationId, setOpeningConversationId] =
    useState(null);
  const [deletingConversationId, setDeletingConversationId] =
    useState(null);

  const [chatError, setChatError] = useState("");

  const [publishingMessageId, setPublishingMessageId] = useState(null);
  const [publishDialog, setPublishDialog] = useState(null);
  const [publishError, setPublishError] = useState("");

  const [sidebarOpen, setSidebarOpen] = useState(true);

  const inputRef = useRef(null);

  // Load conversation history after admin access is verified.
  const loadConversations = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAdmin) return;

      try {
        const response = await fetch(`${AI_API_URL}/conversations`, {
          method: "GET",
          credentials: "include",
        });

        const result = await parseResponse(response);
        const conversationList = Array.isArray(result.data)
          ? result.data
          : result.data?.conversations || [];

        setConversations(conversationList);
        setHistoryError("");
      } catch (error) {
        console.error("Load Conversations Error:", error);

        if (!silent) {
          setHistoryError(
            error.message || "Failed to load chat history."
          );
        }
      } finally {
        if (!silent) {
          setIsHistoryLoading(false);
        }
      }
    },
    [isAdmin]
  );

  useEffect(() => {
    if (isPending || !isAdmin) return undefined;

    // Defer so history-loading state updates happen outside the effect body.
    const timer = window.setTimeout(() => {
      loadConversations();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [isPending, isAdmin, loadConversations]);

  const retryLoadConversations = () => {
    setIsHistoryLoading(true);
    setHistoryError("");
    loadConversations();
  };

  // Create a fresh empty conversation from the sidebar/header button.
  const createNewConversation = async () => {
    if (
      isCreatingConversation ||
      isLoading ||
      publishingMessageId !== null
    ) {
      return;
    }

    try {
      setIsCreatingConversation(true);
      const conversation = await requestNewConversation();
      const newConversationId = conversation._id;

      setConversationId(newConversationId);
      setMessages([]);
      setInput("");
      setChatError("");

      setConversations((previous) => [
        conversation,
        ...previous.filter(
          (item) => (item._id || item.id) !== newConversationId
        ),
      ]);

      inputRef.current?.focus();
    } catch (error) {
      console.error("Create Conversation Error:", error);
      toast.error(error.message || "Unable to create a new chat.");
    } finally {
      setIsCreatingConversation(false);
    }
  };

  // Open a previous conversation (ownership is enforced by the backend).
  const openConversation = async (id) => {
    if (
      !id ||
      isLoading ||
      isCreatingConversation ||
      publishingMessageId !== null ||
      openingConversationId
    ) {
      return;
    }

    try {
      setOpeningConversationId(id);
      setChatError("");

      const response = await fetch(`${AI_API_URL}/conversations/${id}`, {
        method: "GET",
        credentials: "include",
      });

      const result = await parseResponse(response);
      const conversation = result.data?.conversation || result.data;

      setConversationId(conversation._id || conversation.id || id);
      setMessages(formatMessages(conversation.messages || []));
      setInput("");
      inputRef.current?.focus();
    } catch (error) {
      console.error("Open Conversation Error:", error);
      toast.error(error.message || "Unable to open this conversation.");
    } finally {
      setOpeningConversationId(null);
    }
  };

  // Delete a conversation after confirmation.
  const handleDeleteConversation = async (id) => {
    if (!id || deletingConversationId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      setDeletingConversationId(id);

      const response = await fetch(`${AI_API_URL}/conversations/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      await parseResponse(response);

      setConversations((previous) =>
        previous.filter((item) => (item._id || item.id) !== id)
      );

      if (conversationId === id) {
        setConversationId(null);
        setMessages([]);
        setInput("");
        setChatError("");
      }

      toast.success("Conversation deleted.");
    } catch (error) {
      console.error("Delete Conversation Error:", error);
      toast.error(error.message || "Unable to delete conversation.");
    } finally {
      setDeletingConversationId(null);
    }
  };

  // Send a message to the AI Assistant.
  const sendMessage = async (customMessage) => {
    const userMessage = String(customMessage ?? input).trim();

    if (
      !userMessage ||
      isLoading ||
      isCreatingConversation ||
      publishingMessageId !== null ||
      openingConversationId
    ) {
      return;
    }

    let activeConversationId = conversationId;
    let userMessageAdded = false;

    setChatError("");
    setIsLoading(true);

    try {
      // Create a conversation automatically if none is selected yet.
      if (!activeConversationId) {
        const newConversation = await requestNewConversation();
        activeConversationId = newConversation._id;

        setConversationId(activeConversationId);
        setConversations((previous) => [
          newConversation,
          ...previous.filter(
            (item) =>
              (item._id || item.id) !== activeConversationId
          ),
        ]);
      }

      const userMessageObject = {
        id: `user-${Date.now()}`,
        role: "user",
        content: userMessage,
        noticeDraft: null,
        blocks: [],
        report: null,
        publishedNotice: null,
        isError: false,
      };

      setMessages((previous) => [...previous, userMessageObject]);
      userMessageAdded = true;
      setInput("");

      const response = await fetch(`${AI_API_URL}/chat`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          conversationId: activeConversationId,
        }),
      });

      const result = await parseResponse(response);
      const data = result.data || {};

      const assistantMessage = {
        id: data.messageId || `assistant-${Date.now()}`,
        serverMessageId: data.messageId || null,
        role: "assistant",
        content:
          data.reply ||
          data.message ||
          "I couldn't generate a response.",
        noticeDraft: data.noticeDraft || null,
        blocks: Array.isArray(data.blocks) ? data.blocks : [],
        report: data.report || null,
        toolSummary: Array.isArray(data.toolSummary)
          ? data.toolSummary
          : [],
        publishedNotice: null,
        isError: false,
      };

      setMessages((previous) => [...previous, assistantMessage]);

      await loadConversations({ silent: true });
    } catch (error) {
      console.error("AI Chat Error:", error);

      const errorMessage =
        error.message || "Something went wrong. Please try again.";

      if (!userMessageAdded) {
        setInput(userMessage);
      }

      setChatError(errorMessage);
      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: errorMessage,
          isError: true,
        },
      ]);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  // Open the explicit publish confirmation dialog first.
  const handleRequestPublishNotice = (message) => {
    if (
      !message?.noticeDraft ||
      message.publishedNotice ||
      publishingMessageId !== null
    ) {
      return;
    }

    setPublishError("");
    setPublishDialog({
      messageId: message.id,
      serverMessageId: message.serverMessageId || null,
      conversationId: conversationId || null,
      draft: message.noticeDraft,
    });
  };

  const handleCancelPublishNotice = () => {
    if (publishingMessageId !== null) return;
    setPublishDialog(null);
    setPublishError("");
  };

  // Publish only after explicit admin confirmation.
  const handleConfirmPublishNotice = async () => {
    if (!publishDialog || publishingMessageId !== null) return;

    const {
      draft,
      messageId,
      serverMessageId,
      conversationId: targetConversationId,
    } = publishDialog;

    try {
      setPublishingMessageId(messageId);
      setPublishError("");

      const body = {
        title: draft.title,
        description: draft.description,
        category: draft.category,
        priority: draft.priority,
        expiryDate: draft.expiryDate || null,
      };

      if (targetConversationId) {
        body.conversationId = targetConversationId;
      }

      if (serverMessageId) {
        body.messageId = serverMessageId;
      }

      const response = await fetch(`${AI_API_URL}/notices/publish`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const result = await parseResponse(response);
      const data = result.data || {};

      const publishedNotice = {
        noticeId: data.noticeId || null,
        title: data.title || draft.title,
        description: data.description || draft.description,
        category: data.category || draft.category,
        priority: data.priority || draft.priority,
        expiryDate: data.expiryDate ?? draft.expiryDate ?? null,
        status: data.status || "PUBLISHED",
        createdAt: data.createdAt || new Date().toISOString(),
        publishedAt: data.publishedAt || new Date().toISOString(),
      };

      setMessages((previous) =>
        previous.map((message) =>
          message.id === messageId
            ? { ...message, publishedNotice }
            : message
        )
      );

      setPublishDialog(null);
      setPublishError("");
      toast.success(result.message || "Notice published successfully.");

      await loadConversations({ silent: true });
    } catch (error) {
      console.error("Publish Notice Error:", error);
      const errorMessage =
        error.message || "Unable to publish notice.";
      setPublishError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setPublishingMessageId(null);
    }
  };

  if (isPending) {
    return <AuthLoadingState />;
  }

  if (!isAdmin) {
    return <AdminAccessRequired />;
  }

  const isComposerBlocked =
    publishingMessageId !== null ||
    isCreatingConversation ||
    Boolean(openingConversationId);
  const isBusy = isLoading || isComposerBlocked;
  const showWelcome = messages.length === 0 && !openingConversationId;

  return (
    <>
      <div className="relative flex h-[calc(100vh-4rem)] min-h-[600px] overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0B0D1B] text-white shadow-2xl">
        <AIChatSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          conversations={conversations}
          conversationId={conversationId}
          isHistoryLoading={isHistoryLoading}
          historyError={historyError}
          onRetryHistory={retryLoadConversations}
          onNewChat={createNewConversation}
          onOpenConversation={openConversation}
          onDeleteConversation={handleDeleteConversation}
          deletingConversationId={deletingConversationId}
          openingConversationId={openingConversationId}
          isLoading={isLoading || publishingMessageId !== null}
          isCreatingConversation={isCreatingConversation}
        />

        {/* Main Chat */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="flex items-center justify-between border-b border-white/[0.07] bg-[#101225]/80 px-4 py-4 backdrop-blur-xl sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
                  title="Open chat history"
                  aria-label="Open chat history"
                >
                  <PanelLeftOpen size={18} />
                </button>
              )}

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/20 to-indigo-500/20 text-violet-300">
                <Sparkles size={20} />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold text-white sm:text-base">
                  School Diary AI
                </h1>
                <p className="text-[10px] text-emerald-400">
                  <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Admin Assistant
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={createNewConversation}
              disabled={isBusy}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
            >
              {isCreatingConversation ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Plus size={15} />
              )}
              <span className="hidden sm:inline">New Chat</span>
            </button>
          </header>

          {/* Chat Area */}
          <main className="flex flex-1 flex-col overflow-y-auto px-4 sm:px-8">
            {openingConversationId ? (
              <div className="mx-auto w-full max-w-4xl">
                <LoadingSkeleton />
              </div>
            ) : showWelcome ? (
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
                    Ask about students, attendance, payments, academics,
                    reports, smart search and school insights — grounded
                    in your school&apos;s real data.
                  </p>
                </motion.div>

                <SuggestedPrompts
                  variant="welcome"
                  onSelect={(prompt) => sendMessage(prompt)}
                  disabled={isBusy}
                />
              </div>
            ) : (
              <AIMessageList
                messages={messages}
                isLoading={isLoading}
                onRequestPublish={handleRequestPublishNotice}
                publishingMessageId={publishingMessageId}
                publishDisabled={
                  isComposerBlocked || deletingConversationId !== null
                }
              />
            )}

            {/* Message Input */}
            <div className="sticky bottom-0 mx-auto w-full max-w-4xl bg-gradient-to-t from-[#0B0D1B] via-[#0B0D1B]/95 to-transparent pb-5 pt-4">
              {chatError && (
                <div className="mb-3">
                  <ErrorBanner message={chatError} />
                </div>
              )}

              {messages.length > 0 && !openingConversationId && (
                <SuggestedPrompts
                  variant="compact"
                  onSelect={(prompt) => sendMessage(prompt)}
                  disabled={isBusy}
                />
              )}

              <AIComposer
                value={input}
                onChange={setInput}
                onSubmit={handleSubmit}
                isLoading={isLoading}
                disabled={isComposerBlocked}
                inputRef={inputRef}
              />

              <p className="mt-3 text-center text-[10px] text-slate-600">
                School Diary AI can make mistakes. Please verify important
                information.
              </p>
            </div>
          </main>
        </div>
      </div>

      <PublishConfirmationDialog
        open={Boolean(publishDialog)}
        draft={publishDialog?.draft || null}
        isPublishing={publishingMessageId !== null}
        error={publishError}
        onCancel={handleCancelPublishNotice}
        onConfirm={handleConfirmPublishNotice}
      />
    </>
  );
}
