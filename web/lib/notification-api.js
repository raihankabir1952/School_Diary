const getNotificationsBaseUrl = () =>
  `${process.env.NEXT_PUBLIC_API_URL}/api/notifications`;

const parseJsonSafely = async (response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const request = async (path, options = {}) => {
  let response;

  try {
    response = await fetch(`${getNotificationsBaseUrl()}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    const networkError = new Error(
      "Unable to reach the server. Please check your connection and try again."
    );
    networkError.cause = error;
    throw networkError;
  }

  const result = await parseJsonSafely(response);

  if (!response.ok || result?.success === false) {
    const error = new Error(
      result?.message || `Request failed with status ${response.status}.`
    );
    error.status = response.status;
    throw error;
  }

  return result?.data ?? result;
};

export const fetchNotifications = async ({
  page = 1,
  limit = 10,
  signal,
} = {}) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  const data = await request(`/?${params.toString()}`, {
    method: "GET",
    signal,
  });

  return {
    notifications: Array.isArray(data?.notifications)
      ? data.notifications
      : [],
    pagination: data?.pagination || {
      page,
      limit,
      total: 0,
      totalPages: 1,
      hasMore: false,
    },
  };
};

export const fetchUnreadCount = async ({ signal } = {}) => {
  const data = await request("/unread-count", {
    method: "GET",
    signal,
  });
  const count = Number(data?.unreadCount);

  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
};

export const markNotificationRead = async (notificationId) => {
  if (typeof notificationId !== "string" || !notificationId.trim()) {
    throw new Error("Notification ID is required.");
  }

  return await request(
    `/${encodeURIComponent(notificationId.trim())}/read`,
    {
      method: "PATCH",
    }
  );
};

export const markAllNotificationsRead = async () => {
  const data = await request("/read-all", {
    method: "PATCH",
  });

  return {
    updatedCount: Number(data?.updatedCount) || 0,
  };
};

export const deleteNotification = async (notificationId) => {
  if (typeof notificationId !== "string" || !notificationId.trim()) {
    throw new Error("Notification ID is required.");
  }

  return await request(`/${encodeURIComponent(notificationId.trim())}`, {
    method: "DELETE",
  });
};
