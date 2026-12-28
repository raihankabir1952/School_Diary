"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  School,
  BookOpen,
  NotebookPen,
  ClipboardCheck,
  CalendarDays,
  CalendarClock,
  Bell,
  Settings,
  Award,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";
import { authClient } from "@/lib/auth-client";

const menuItems = [
  { title: "Dashboard", href: "/teacher-dashboard", icon: LayoutDashboard },
  {
    title: "My Classes",
    href: "/teacher-dashboard/classes",
    icon: School,
    comingSoon: true,
  },
  { title: "Results", href: "/teacher-dashboard/results", icon: Award },
  { title: "Diary Entries", href: "/teacher-dashboard/diary", icon: NotebookPen },
  { title: "Homework", href: "/teacher-dashboard/homework", icon: BookOpen },
  { title: "Attendance", href: "/teacher-dashboard/attendance", icon: ClipboardCheck },
  { title: "My Schedule", href: "/teacher-dashboard/schedule", icon: CalendarClock },
  { title: "Leave Applications", href: "/teacher-dashboard/leaves", icon: CalendarDays },
  { title: "Notice Board", href: "/teacher-dashboard/notices", icon: Bell },
  { title: "Settings", href: "/teacher-dashboard/settings", icon: Settings },
];

const pageTitles = {
  "/teacher-dashboard": "Teacher Dashboard",
  "/teacher-dashboard/classes": "My Classes",
  "/teacher-dashboard/results": "My Results",
  "/teacher-dashboard/results/marks-entry": "Marks Entry",
  "/teacher-dashboard/results/edit-requests": "Edit Requests",
  "/teacher-dashboard/diary": "Diary Entries",
  "/teacher-dashboard/homework": "Homework",
  "/teacher-dashboard/attendance": "Attendance",
  "/teacher-dashboard/schedule": "My Schedule",
  "/teacher-dashboard/leaves": "Leave Applications",
  "/teacher-dashboard/notices": "Notice Board",
  "/teacher-dashboard/settings": "Settings",
};

const TeacherDashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Logged-in teacher identity from the Better Auth session
  const { data: session } = authClient.useSession();
  const userName = session?.user?.name || "Teacher";
  const userInitial = userName.trim().charAt(0).toUpperCase() || "T";

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menuItems={menuItems}
        homeHref="/teacher-dashboard"
        panelLabel="Teacher Panel"
      />
      <div className="min-w-0 lg:pl-72">
        <Header
          onMenuClick={() => setIsSidebarOpen(true)}
          pageTitles={pageTitles}
          subtitle="Welcome to School Diary Teacher Panel"
          userName={userName}
          userRole="Teacher"
          userInitial={userInitial}
        />
        <main className="mx-auto w-full max-w-[1600px] p-4 pb-12 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default TeacherDashboardLayout;
