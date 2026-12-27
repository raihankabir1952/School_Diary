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
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";
import { authClient } from "@/lib/auth-client";

// Dashboard, My Children, and Leave Applications are functional routes.
// Notice Board links to the public notices page. The remaining pages do
// not exist yet, so they are marked comingSoon: the sidebar renders them
// as non-navigable "Coming Soon" items (Logout is rendered by the Sidebar
// footer). Remove comingSoon when each page is created.
const menuItems = [
  { title: "Dashboard", href: "/parent-dashboard", icon: LayoutDashboard },
  { title: "My Children", href: "/parent-dashboard/children", icon: Baby },
  { title: "Class Routine", href: "/parent-dashboard/routine", icon: CalendarDays },
  { title: "Results", href: "/parent-dashboard/results", icon: Award },
  { title: "Child's Diary", href: "/parent-dashboard/diary", icon: NotebookPen,  },
  { title: "Attendance", href: "/parent-dashboard/attendance", icon: ClipboardCheck },
  { title: "Homework", href: "/parent-dashboard/homework", icon: ListTodo, },
  { title: "Activities", href: "/parent-dashboard/activities", icon: Trophy, comingSoon: true },
  { title: "Leave Applications", href: "/parent-dashboard/leaves", icon: CalendarDays },
  { title: "Notice Board", href: "/notices", icon: Bell },
  { title: "Settings", href: "/parent-dashboard/settings", icon: Settings, comingSoon: true },
];

const pageTitles = {
  "/parent-dashboard": "Parent Dashboard",
  "/parent-dashboard/children": "My Children",
  "/parent-dashboard/attendance": "Attendance",
  "/parent-dashboard/results": "Child Results",
  "/parent-dashboard/leaves": "Leave Applications",
  "/parent-dashboard/routine": "Class Routine",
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
      />
      <div className="lg:pl-72">
        <Header
          onMenuClick={() => setIsSidebarOpen(true)}
          pageTitles={pageTitles}
          subtitle="Welcome to School Diary Parent Panel"
          userName={userName}
          userRole="Parent"
          userInitial={userInitial}
        />
        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
};

export default ParentDashboardLayout;
