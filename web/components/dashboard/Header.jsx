"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  ChevronDown,
  Settings,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import NotificationBell from "@/components/dashboard/NotificationBell";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const defaultPageTitles = {
  "/dashboard": "Dashboard Overview",
  "/dashboard/users": "User Management",
  "/dashboard/coordinators": "Activity Coordinators",
  "/dashboard/students": "Students",
  "/dashboard/students/add": "Add Student",
  "/dashboard/parent-students": "Parent – Student Links",
  "/dashboard/payments": "Payment Collection",
  "/dashboard/teachers": "Teachers",
  "/dashboard/teachers/add": "Add Teacher",
  "/dashboard/classes": "Classes & Sections",
  "/dashboard/subjects": "Subjects",
  "/dashboard/class-subjects": "Class Subjects",
  "/dashboard/routines": "Class Routine",
  "/dashboard/exams": "Exams",
  "/dashboard/exams/create": "Create Exam",
  "/dashboard/results": "Results",
  "/dashboard/results/grading": "Grading Configuration",
  "/dashboard/results/edit-requests": "Edit Requests",
  "/dashboard/academic-years": "Academic Years",
  "/dashboard/attendance": "Attendance",
  "/dashboard/leaves": "Leave Applications",
  "/dashboard/diary": "Diary Management",
  "/dashboard/activities": "Activities",
  "/dashboard/activities/create": "Create Activity",
  "/dashboard/notices": "Notice Board",
  "/dashboard/notices/create": "Create Notice",
  "/dashboard/settings": "Settings",
};

const formatRole = (role) => {
  if (!role) return "Account";

  return role
    .split("_")
    .filter(Boolean)
    .map(
      (part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
    )
    .join(" ");
};

const getWorkspaceLabel = (pathname = "") => {
  if (pathname.startsWith("/teacher-dashboard")) return "Teacher workspace";
  if (pathname.startsWith("/student-dashboard")) return "Student workspace";
  if (pathname.startsWith("/parent-dashboard")) return "Parent workspace";
  if (pathname.startsWith("/coordinator-dashboard")) {
    return "Coordinator workspace";
  }
  return "Admin workspace";
};

const Header = ({
  onMenuClick,
  pageTitles = defaultPageTitles,
  subtitle = "Welcome to School Diary Admin Panel",
  userName = "Administrator",
  userRole = "Admin",
  userInitial = "A",
}) => {
  const pathname = usePathname();

  const [profile, setProfile] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileMenuRef = useRef(null);

  // Fetch logged-in user's profile
  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const response = await fetch(`${API_URL}/api/users/profile`, {
          method: "GET",
          credentials: "include",
        });

        const result = await response.json();

        if (response.ok && result.success && isMounted) {
          setProfile(result.data);
          setImageError(false);
        }
      } catch (error) {
        console.error("Failed to load profile:", error);
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  // Close the profile menu on outside click or Escape.
  useEffect(() => {
    if (!isProfileOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setIsProfileOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProfileOpen]);

  const dynamicPageTitle =
    pathname.startsWith("/dashboard/teachers/") &&
    pathname.endsWith("/edit")
      ? "Edit Teacher"
      : pathname.startsWith("/dashboard/teachers/") &&
          !pathname.endsWith("/add")
        ? "Teacher Details"
        : pathname.startsWith("/dashboard/students/") &&
            pathname.endsWith("/edit")
          ? "Edit Student"
          : pathname.startsWith("/dashboard/students/") &&
              !pathname.endsWith("/add")
            ? "Student Details"
            : pathname.startsWith("/dashboard/exams/")
              ? "Exam Details"
              : pathname.startsWith("/dashboard/results/")
                ? "Result Review"
                : null;

  const pageTitle =
    pageTitles[pathname] || dynamicPageTitle || "Dashboard";

  const profileHref = pathname.startsWith("/teacher-dashboard")
    ? "/teacher-dashboard/settings"
    : pathname.startsWith("/student-dashboard")
      ? "/student-dashboard/settings"
      : pathname.startsWith("/parent-dashboard")
        ? "/parent-dashboard/settings"
        : pathname.startsWith("/coordinator-dashboard")
          ? "/coordinator-profile"
          : "/dashboard/settings";

  const displayName = profile?.name || userName;
  const displayRole = formatRole(profile?.userRole || userRole);
  const displayImage = profile?.image;
  const displayInitial =
    displayName?.charAt(0)?.toUpperCase() || userInitial;
  const workspaceLabel = getWorkspaceLabel(pathname);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E9E6F7]/80 bg-white/85 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75">
      <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:h-20 lg:px-8">
        {/* Left Section */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onMenuClick}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6E3F5] bg-white text-[#3730A3] shadow-[0_1px_2px_rgba(17,24,39,0.04)] transition hover:border-[#D5D0EF] hover:bg-[#F8F7FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 lg:hidden"
            aria-label="Open sidebar"
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0">
            <p className="hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6D67B8] sm:flex">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#3730A3]/70"
                aria-hidden="true"
              />
              {workspaceLabel}
            </p>

            <h1 className="truncate text-[17px] font-semibold tracking-tight text-[#111827] sm:mt-0.5 sm:text-[19px]">
              {pageTitle}
            </h1>

            <p className="hidden truncate text-xs text-[#6B7280] sm:block">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <NotificationBell />

          <span
            className="hidden h-7 w-px bg-[#ECEAF7] sm:block"
            aria-hidden="true"
          />

          <div ref={profileMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsProfileOpen((open) => !open)}
              aria-label="Open account menu"
              aria-haspopup="menu"
              aria-expanded={isProfileOpen}
              className={`flex shrink-0 items-center gap-2 rounded-xl border px-1.5 py-1 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 sm:gap-2.5 sm:pr-2.5 ${
                isProfileOpen
                  ? "border-[#D9D4F2] bg-[#F8F7FF]"
                  : "border-transparent hover:border-[#E6E3F5] hover:bg-[#F8F7FF]"
              }`}
            >
              <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-indigo-100 ring-2 ring-white shadow-[0_0_0_1px_rgba(55,48,163,0.12)] sm:h-10 sm:w-10">
                {displayImage && !imageError ? (
                  <img
                    src={displayImage}
                    alt={displayName}
                    className="h-full w-full rounded-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-indigo-50 text-sm font-bold text-[#3730A3]">
                    {displayInitial}
                  </span>
                )}
              </span>

              <span className="hidden min-w-0 max-w-[150px] sm:block">
                <span className="block truncate text-[13px] font-semibold leading-tight text-[#111827]">
                  {displayName}
                </span>
                <span className="mt-0.5 block truncate text-[11px] leading-tight text-[#6B7280]">
                  {displayRole}
                </span>
              </span>

              <ChevronDown
                size={15}
                className={`hidden shrink-0 text-gray-400 transition-transform duration-200 sm:block ${
                  isProfileOpen ? "rotate-180 text-[#3730A3]" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {isProfileOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 overflow-hidden rounded-2xl border border-[#E8E5F6] bg-white shadow-[0_24px_60px_-24px_rgba(17,24,39,0.3)]"
              >
                <div className="border-b border-[#F0EEF9] bg-[#FBFAFF] px-4 py-3.5">
                  <p className="truncate text-sm font-semibold text-[#111827]">
                    {displayName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#6B7280]">
                    {profile?.email || displayRole}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#3730A3]">
                    <ShieldCheck size={11} />
                    {displayRole}
                  </span>
                </div>

                <div className="p-2">
                  <Link
                    href={profileHref}
                    role="menuitem"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-[#F5F3FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200"
                  >
                    <Settings size={16} className="shrink-0" />
                    Account settings
                  </Link>

                  <Link
                    href="/"
                    role="menuitem"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-[#F5F3FF] hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200"
                  >
                    <ExternalLink size={16} className="shrink-0" />
                    Visit website
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
