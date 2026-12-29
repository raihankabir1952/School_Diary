const NotificationsSkeleton = ({ count = 4 }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading notifications"
      className="space-y-1 p-3"
    >
      <span className="sr-only">Loading notifications...</span>

      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex gap-3 rounded-xl px-1 py-3">
          <div className="h-9 w-9 shrink-0 animate-pulse rounded-xl bg-indigo-100" />

          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-indigo-100/80" />
            <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-gray-100" />
            <div className="h-2.5 w-1/3 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default NotificationsSkeleton;
