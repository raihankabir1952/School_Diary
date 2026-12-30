"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Bell } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { fetchUnreadCount } from "@/lib/notification-api";
import NotificationDropdown from "./NotificationDropdown";

const POLL_INTERVAL_MS = 45_000;

// Shared unread-count store. Multiple mounted bells (dashboard Header and
// public Navbar) share one polling loop and one unread count so we never run
// duplicate timers or background full-list requests.
let sharedUnreadCount = 0;
const unreadListeners = new Set();
let pollTimer = null;
let visibilityHandler = null;
let pollerCount = 0;
let currentAccountId = null;
let inflightRefresh = null;
let requestToken = 0;

const emitUnreadChange = () => {
  for (const listener of unreadListeners) {
    listener();
  }
};

const subscribeUnread = (listener) => {
  unreadListeners.add(listener);

  return () => {
    unreadListeners.delete(listener);
  };
};

const getUnreadSnapshot = () => sharedUnreadCount;
const getServerUnreadSnapshot = () => 0;

const setSharedUnreadCount = (valueOrUpdater) => {
  const current = sharedUnreadCount;
  const nextValue =
    typeof valueOrUpdater === "function"
      ? valueOrUpdater(current)
      : valueOrUpdater;
  const numericValue = Number(nextValue);
  const next = Number.isFinite(numericValue)
    ? Math.max(0, Math.floor(numericValue))
    : 0;

  if (next !== sharedUnreadCount) {
    sharedUnreadCount = next;
    emitUnreadChange();
  }
};

const refreshUnreadForAccount = (accountId) => {
  if (!accountId || currentAccountId !== accountId) {
    return Promise.resolve();
  }

  if (inflightRefresh) {
    return inflightRefresh;
  }

  const token = ++requestToken;
  const request = (async () => {
    try {
      const count = await fetchUnreadCount();

      if (currentAccountId === accountId && token === requestToken) {
        setSharedUnreadCount(count);
      }
    } catch {
      // Background count refresh failures are silent; keep the last count.
    } finally {
      if (inflightRefresh === request) {
        inflightRefresh = null;
      }
    }
  })();

  inflightRefresh = request;
  return request;
};

const startGlobalPolling = () => {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  if (pollTimer === null) {
    pollTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshUnreadForAccount(currentAccountId);
      }
    }, POLL_INTERVAL_MS);
  }

  if (!visibilityHandler) {
    visibilityHandler = () => {
      if (document.visibilityState === "visible") {
        refreshUnreadForAccount(currentAccountId);
      }
    };
    document.addEventListener("visibilitychange", visibilityHandler);
  }
};

const stopGlobalPolling = () => {
  if (typeof window !== "undefined" && pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }

  if (typeof document !== "undefined" && visibilityHandler) {
    document.removeEventListener("visibilitychange", visibilityHandler);
    visibilityHandler = null;
  }
};

const useUnreadNotifications = (userId) => {
  const unreadCount = useSyncExternalStore(
    subscribeUnread,
    getUnreadSnapshot,
    getServerUnreadSnapshot
  );

  useEffect(() => {
    if (!userId) return undefined;

    if (currentAccountId !== userId) {
      currentAccountId = userId;
      requestToken += 1;
      inflightRefresh = null;
      setSharedUnreadCount(0);
    }

    pollerCount += 1;

    if (pollerCount === 1) {
      startGlobalPolling();
      refreshUnreadForAccount(userId);
    }

    return () => {
      pollerCount = Math.max(0, pollerCount - 1);

      if (pollerCount === 0) {
        stopGlobalPolling();

        if (currentAccountId === userId) {
          currentAccountId = null;
          requestToken += 1;
          inflightRefresh = null;
          setSharedUnreadCount(0);
        }
      }
    };
  }, [userId]);

  const refresh = useCallback(() => {
    if (!userId) return Promise.resolve();

    return refreshUnreadForAccount(userId);
  }, [userId]);

  return {
    unreadCount,
    setUnreadCount: setSharedUnreadCount,
    refresh,
  };
};

const NotificationBellContent = ({ userId }) => {
  const dropdownId = useId();
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  const { unreadCount, setUnreadCount, refresh } =
    useUnreadNotifications(userId);

  // Close on outside click or Escape while the dropdown is open.
  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    refresh();
    setIsOpen(true);
  };

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);
  const buttonLabel =
    unreadCount > 0
      ? `Notifications, ${unreadCount} unread`
      : "Notifications";

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-label={buttonLabel}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? dropdownId : undefined}
        title={buttonLabel}
        className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6E3F5] bg-white text-[#3730A3] shadow-[0_1px_2px_rgba(17,24,39,0.04)] transition hover:border-[#D5D0EF] hover:bg-[#F8F7FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200"
      >
        <Bell size={20} strokeWidth={2.15} aria-hidden="true" />

        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
          >
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && (
        <NotificationDropdown
          id={dropdownId}
          className="fixed inset-x-3 top-[72px] z-[70] max-h-[min(72dvh,34rem)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[380px] sm:max-w-[calc(100vw-2rem)]"
          unreadCount={unreadCount}
          setUnreadCount={setUnreadCount}
          onClose={handleClose}
        />
      )}
    </div>
  );
};

const NotificationBell = () => {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id || null;

  if (!userId) {
    return null;
  }

  return <NotificationBellContent userId={userId} />;
};

export default NotificationBell;
