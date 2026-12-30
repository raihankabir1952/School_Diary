"use client";

import { useEffect, useState } from "react";
import {
  Baby,
  Bell,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  GraduationCap,
  Loader2,
  AlertCircle,
  RefreshCw,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  StatCard,
  SectionCard,
  QuickActions,
  Badge,
  WelcomeSection,
} from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?";

const formatDate = (date) => {
  if (!date) return "Not provided";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const ParentDashboardPage = () => {
  // Logged-in parent identity from the Better Auth session
  const { data: session } = authClient.useSession();
  const parentName = session?.user?.name || "Parent";
  const parentInitial = parentName.trim().charAt(0).toUpperCase() || "P";

  // Linked children (fetched from the API — no demo data)
  const [children, setChildren] = useState([]);
  const [childrenLoading, setChildrenLoading] = useState(true);
  const [childrenError, setChildrenError] = useState(null);

  // Selected child's permitted profile (relationship verified server-side)
  const [selectedId, setSelectedId] = useState(null);
  const [childProfile, setChildProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);

  const fetchChildren = async () => {
    try {
      const response = await fetch(`${API_URL}/api/parents/children`, {
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch your children.");
      }

      const linkedChildren = result.data || [];

      setChildren(linkedChildren);
      setChildrenError(null);
      setSelectedId((current) =>
        current && linkedChildren.some((item) => item.studentId === current)
          ? current
          : linkedChildren[0]?.studentId || null
      );
    } catch (error) {
      setChildrenError(error.message || "Something went wrong.");
      setChildren([]);
      setSelectedId(null);
    } finally {
      setChildrenLoading(false);
    }
  };

  // Initial load — the loader is defined inside the effect so no state
  // updates run synchronously while the effect itself executes.
  useEffect(() => {
    let cancelled = false;

    const loadChildren = async () => {
      try {
        const response = await fetch(`${API_URL}/api/parents/children`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to fetch your children.");
        }

        if (cancelled) return;

        const linkedChildren = result.data || [];

        setChildren(linkedChildren);
        setChildrenError(null);
        setSelectedId((current) =>
          current && linkedChildren.some((item) => item.studentId === current)
            ? current
            : linkedChildren[0]?.studentId || null
        );
      } catch (error) {
        if (cancelled) return;
        setChildrenError(error.message || "Something went wrong.");
        setChildren([]);
        setSelectedId(null);
      } finally {
        if (!cancelled) setChildrenLoading(false);
      }
    };

    loadChildren();

    return () => {
      cancelled = true;
    };
  }, []);

  // Selecting a child clears the previous profile immediately (event
  // handler, not an effect) so stale data is never shown.
  const handleSelectChild = (studentId) => {
    setSelectedId(studentId);
    setChildProfile(null);
    setProfileError(null);
  };

  // Fetch the selected child's permitted profile whenever selection changes
  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;

    const loadProfile = async () => {
      try {
        setProfileLoading(true);
        setProfileError(null);

        const response = await fetch(
          `${API_URL}/api/parents/children/${selectedId}`,
          { credentials: "include" }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to fetch child profile.");
        }

        if (!cancelled) setChildProfile(result.data);
      } catch (error) {
        if (cancelled) return;
        setProfileError(error.message || "Something went wrong.");
        setChildProfile(null);
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const selectedChild = children.find((item) => item.studentId === selectedId);

  // Only show the profile if it belongs to the selected child
  const activeProfile =
    childProfile?.studentId === selectedId ? childProfile : null;

  const statistics = [
    {
      title: "Children Overview",
      value: String(children.length),
      sub:
        children.length === 1
          ? "1 child linked to your account"
          : `${children.length} children linked to your account`,
      icon: Baby,
      color: "bg-indigo-100 text-[#3730A3]",
    },
    {
      title: "Selected Child",
      value: activeProfile?.className || selectedChild?.className || "—",
      sub: activeProfile?.name || selectedChild?.name || "Select a child",
      icon: GraduationCap,
      color: "bg-sky-100 text-sky-600",
    },
    {
      title: "Roll Number",
      value: activeProfile?.rollNumber || selectedChild?.rollNumber || "—",
      sub: activeProfile?.sectionName
        ? `Section ${activeProfile.sectionName}`
        : selectedChild?.sectionName
          ? `Section ${selectedChild.sectionName}`
          : "For the selected child",
      icon: Users,
      color: "bg-amber-100 text-amber-600",
    },
    {
      title: "Academic Year",
      value:
        activeProfile?.academicYear || selectedChild?.academicYear || "—",
      sub: activeProfile?.studentId || selectedChild?.studentId || "",
      icon: CheckCircle2,
      color: "bg-emerald-100 text-emerald-600",
    },
  ];

  const infoFields = activeProfile
    ? [
        { label: "Student ID", value: activeProfile.studentId },
        { label: "Class", value: activeProfile.className },
        { label: "Section", value: activeProfile.sectionName },
        { label: "Roll Number", value: activeProfile.rollNumber },
        { label: "Academic Year", value: activeProfile.academicYear },
        { label: "Admission Date", value: formatDate(activeProfile.admissionDate) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <WelcomeSection
        title={`Welcome back, ${parentName}!`}
        subtitle="Follow your children's school day at a glance."
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-[#3730A3]">
          <GraduationCap size={16} />
          {childrenLoading
            ? "Loading your children..."
            : `${children.length} ${children.length === 1 ? "child" : "children"} linked`}
        </span>
      </WelcomeSection>

      {/* Loading state */}
      {childrenLoading && (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-indigo-100/70 bg-white p-10 text-center shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
          <p className="mt-4 text-sm text-gray-500">Loading your children...</p>
        </section>
      )}

      {/* Error state */}
      {!childrenLoading && childrenError && (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertCircle size={22} />
          </div>
          <h3 className="mt-4 text-base font-semibold text-red-700">
            Could not load your children
          </h3>
          <p className="mt-1 break-words text-sm text-red-600">{childrenError}</p>
          <button
            type="button"
            onClick={() => {
              setChildrenLoading(true);
              setChildrenError(null);
              fetchChildren();
            }}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </section>
      )}

      {/* Empty state — no linked children */}
      {!childrenLoading && !childrenError && children.length === 0 && (
        <section className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center sm:py-14">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
            <Baby size={30} />
          </div>
          <h3 className="mt-4 text-lg font-bold text-[#1F2937]">
            No children linked yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
            Your account does not have any linked students yet. Once the school
            administrator links your children to your account, they will appear
            here.
          </p>
        </section>
      )}

      {/* Children loaded */}
      {!childrenLoading && !childrenError && children.length > 0 && (
        <>
          {/* Child selector */}
          <section
            aria-label="Select child"
            className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-6"
          >
            <h3 className="text-lg font-bold tracking-tight text-[#1F2937]">
              Select a child
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-gray-500">
              Switch between your children to see their overview.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {children.map((child) => {
                const isSelected = child.studentId === selectedId;

                return (
                  <button
                    key={child.studentId}
                    type="button"
                    onClick={() => handleSelectChild(child.studentId)}
                    aria-pressed={isSelected}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition sm:gap-4 ${
                      isSelected
                        ? "border-[#3730A3] bg-indigo-50 ring-1 ring-[#3730A3]"
                        : "border-indigo-100 bg-white hover:border-indigo-200 hover:bg-indigo-50"
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ${
                        isSelected
                          ? "bg-[#3730A3] text-white"
                          : "bg-indigo-100 text-[#3730A3]"
                      }`}
                    >
                      {child.image ? (
                        <img
                          src={child.image}
                          alt={child.name}
                          className="h-11 w-11 rounded-full object-cover"
                        />
                      ) : (
                        getInitials(child.name)
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[#1F2937]">
                        {child.name}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-gray-500">
                        {child.className || "Class not set"}
                        {child.sectionName ? ` · Section ${child.sectionName}` : ""}
                        {child.rollNumber ? ` · Roll ${child.rollNumber}` : ""}
                      </span>
                    </span>
                    <Badge
                      className={
                        isSelected
                          ? "bg-[#3730A3] text-white"
                          : "bg-indigo-50 text-[#3730A3]"
                      }
                    >
                      {isSelected ? "Viewing" : "View"}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Statistics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statistics.map((item) => (
              <StatCard key={item.title} {...item} />
            ))}
          </section>

          {/* Selected child profile + quick actions */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <SectionCard
              title="Child Profile"
              subtitle={
                profileLoading
                  ? "Loading profile..."
                  : activeProfile
                    ? `${activeProfile.name}'s permitted information`
                    : "Select a child to view their profile."
              }
              className="xl:col-span-2"
            >
              {profileLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                  <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                  Loading child profile...
                </div>
              ) : profileError ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span className="break-words">{profileError}</span>
                </div>
              ) : activeProfile ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-4">
                    {activeProfile.image ? (
                      <img
                        src={activeProfile.image}
                        alt={activeProfile.name}
                        className="h-16 w-16 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-[#3730A3]">
                        {getInitials(activeProfile.name)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="break-words text-lg font-bold text-[#1F2937]">
                        {activeProfile.name}
                      </h4>
                      <p className="break-words text-sm text-gray-500">
                        {activeProfile.className}
                        {activeProfile.sectionName
                          ? ` · Section ${activeProfile.sectionName}`
                          : ""}
                      </p>
                    </div>
                    <span className="ml-auto">
                      <Badge
                        className={
                          activeProfile.accountStatus === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }
                      >
                        {activeProfile.accountStatus || "Not provided"}
                      </Badge>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {infoFields.map((field) => (
                      <div
                        key={field.label}
                        className="rounded-xl border border-indigo-50 bg-[#F8F7FF] p-4"
                      >
                        <p className="text-xs font-medium text-gray-500">
                          {field.label}
                        </p>
                        <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                          {field.value || "Not provided"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-gray-500">
                  No child selected.
                </p>
              )}
            </SectionCard>

            <QuickActions
              actions={[
                {
                  label: "My Children",
                  description: "View all linked children",
                  href: "/parent-dashboard/children",
                  icon: Baby,
                },
                {
                  label: "Apply for Leave",
                  description: "Submit a leave application for a child",
                  href: "/parent-dashboard/leaves",
                  icon: CalendarPlus,
                },
                {
                  label: "Notice Board",
                  description: "Latest school notices",
                  href: "/notices",
                  icon: Bell,
                },
              ]}
            />
          </section>
        </>
      )}
    </div>
  );
};

export default ParentDashboardPage;
