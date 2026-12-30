"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ChevronRight } from "lucide-react";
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

  return (
    <header className="sticky top-0 z-30 border-b border-indigo-100/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:h-20 sm:px-6 lg:px-8">
        {/* Left Section */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onMenuClick}
            className="rounded-xl border border-indigo-100 bg-white p-2 text-[#3730A3] shadow-sm transition hover:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-indigo-200 lg:hidden"
            aria-label="Open sidebar"
          >
            <Menu size={21} />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-[#1F2937] sm:text-lg">
              {pageTitle}
            </h1>

            <p className="hidden truncate text-xs text-gray-500 sm:block">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <NotificationBell />

          <Link
            href={profileHref}
            aria-label="Open account settings"
            className="flex shrink-0 items-center gap-2 rounded-2xl border border-transparent p-1 transition hover:border-indigo-100 hover:bg-indigo-50/70 focus-visible:ring-2 focus-visible:ring-indigo-200 sm:gap-3 sm:pr-3"
          >
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-indigo-100 ring-2 ring-indigo-50 sm:h-10 sm:w-10">
              {displayImage && !imageError ? (
                <img
                  src={displayImage}
                  alt={displayName}
                  className="h-full w-full rounded-full object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-[#3730A3]">
                  {displayInitial}
                </div>
              )}
            </div>

            <div className="hidden min-w-0 max-w-[150px] text-left sm:block">
              <p className="truncate text-sm font-semibold text-[#1F2937]">
                {displayName}
              </p>

              <p className="truncate text-xs text-gray-500">
                {displayRole}
              </p>
            </div>

            <ChevronRight
              size={16}
              className="hidden shrink-0 text-gray-400 sm:block"
            />
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
