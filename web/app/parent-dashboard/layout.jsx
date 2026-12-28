"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  Baby,
  NotebookPen,
  ClipboardCheck,
  ListTodo,
  Trophy,
  CalendarDays,
  Bell,
  Settings,
  Award,
  User,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";
import { authClient } from "@/lib/auth-client";

// All parent dashboard routes are now functional. Notice Board links to
// the public notices page; profile and settings share the same account
// management component.
const menuItems = [
  { title: "Dashboard", href: "/parent-dashboard", icon: LayoutDashboard },
  { title: "My Profile", href: "/parent-dashboard/profile", icon: User },
  { title: "My Children", href: "/parent-dashboard/children", icon: Baby },
  { title: "Class Routine", href: "/parent-dashboard/routine", icon: CalendarDays },
  { title: "Results", href: "/parent-dashboard/results", icon: Award },
  { title: "Child's Diary", href: "/parent-dashboard/diary", icon: NotebookPen },
  { title: "Attendance", href: "/parent-dashboard/attendance", icon: ClipboardCheck },
  { title: "Homework", href: "/parent-dashboard/homework", icon: ListTodo },
  { title: "Activities", href: "/parent-dashboard/activities", icon: Trophy },
  { title: "Leave Applications", href: "/parent-dashboard/leaves", icon: CalendarDays },
  { title: "Notice Board", href: "/notices", icon: Bell },
  { title: "Settings", href: "/parent-dashboard/settings", icon: Settings },
];

const pageTitles = {
  "/parent-dashboard": "Parent Dashboard",
  "/parent-dashboard/profile": "My Profile",
  "/parent-dashboard/settings": "Settings",
  "/parent-dashboard/activities": "Activities",
  "/parent-dashboard/children": "My Children",
  "/parent-dashboard/attendance": "Attendance",
  "/parent-dashboard/results": "Child Results",
  "/parent-dashboard/leaves": "Leave Applications",
  "/parent-dashboard/routine": "Class Routine",
  "/parent-dashboard/diary": "Child's Diary",
  "/parent-dashboard/homework": "Homework",
};

const ParentDashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Logged-in parent identity from the Better Auth session (no hardcoded names)
  const { data: session } = authClient.useSession();
  const userName = session?.user?.name || "Parent";
  const userInitial = userName.trim().charAt(0).toUpperCase() || "P";

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menuItems={menuItems}
        homeHref="/parent-dashboard"
        panelLabel="Parent Panel"
      />
      <div className="min-w-0 lg:pl-72">
        <Header
          onMenuClick={() => setIsSidebarOpen(true)}
          pageTitles={pageTitles}
          subtitle="Welcome to School Diary Parent Panel"
          userName={userName}
          userRole="Parent"
          userInitial={userInitial}
        />
        <main className="mx-auto w-full max-w-[1600px] p-4 pb-12 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default ParentDashboardLayout;
