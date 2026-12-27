
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, Menu, ChevronDown } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const defaultPageTitles = {
  "/dashboard": "Dashboard Overview",
  "/dashboard/users": "User Management",
  "/dashboard/students": "Students",
  "/dashboard/parent-students": "Parent – Student Links",
  "/dashboard/payments": "Payment Collection",
  "/dashboard/teachers": "Teachers",
  "/dashboard/teachers/add": "Add Teacher",
  "/dashboard/classes": "Classes & Sections",
  "/dashboard/subjects": "Subjects",
  "/dashboard/class-subjects": "Class Subjects",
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
  "/dashboard/notices": "Notice Board",
  "/dashboard/settings": "Settings",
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
      : pathname.startsWith("/dashboard/teachers/")
        ? "Teacher Details"
        : pathname.startsWith("/dashboard/students/") &&
          pathname.endsWith("/edit")
          ? "Edit Student"
          : pathname.startsWith("/dashboard/students/")
            ? "Student Details"
            : pathname.startsWith("/dashboard/exams/")
              ? "Exam Details"
              : pathname.startsWith("/dashboard/results/")
                ? "Result Review"
                : null;

  const pageTitle =
    pageTitles[pathname] || dynamicPageTitle || "Dashboard";

  const displayName = profile?.name || userName;
  const displayRole = profile?.userRole || userRole;
  const displayImage = profile?.image;
  const displayInitial =
    displayName?.charAt(0)?.toUpperCase() || userInitial;

  return (
    <header className="sticky top-0 z-40 flex h-20 items-center justify-between border-b border-indigo-100 bg-white px-5 sm:px-8">
      {/* Left Section */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-gray-600 transition hover:bg-indigo-50 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu size={24} />
        </button>

        <div>
          <h1 className="text-lg font-bold text-gray-900 sm:text-xl">
            {pageTitle}
          </h1>

          <p className="hidden text-xs text-gray-500 sm:block">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-3 sm:gap-5">
        {/* Notifications */}
        <button
          className="relative rounded-xl p-2.5 text-gray-600 transition hover:bg-indigo-50"
          aria-label="Notifications"
        >
          <Bell size={21} />

          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
        </button>

        {/* User Profile */}
        <button className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-indigo-50 sm:gap-3">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full">
            {displayImage && !imageError ? (
              <img
                src={displayImage}
                alt={displayName}
                className="h-full w-full rounded-full object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-indigo-100 font-bold text-[#3730A3]">
                {displayInitial}
              </div>
            )}
          </div>

          <div className="hidden text-left sm:block">
            <p className="text-sm font-semibold text-gray-800">
              {displayName}
            </p>

            <p className="text-xs text-gray-500">
              {displayRole}
            </p>
          </div>

          <ChevronDown
            size={16}
            className="hidden text-gray-500 sm:block"
          />
        </button>
      </div>
    </header>
  );
};

export default Header;
