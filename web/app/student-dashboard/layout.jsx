"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  User,
  Banknote,
  ClipboardCheck,
  NotebookPen,
  ListTodo,
  Trophy,
  Bell,
  CalendarDays,
  Settings,
  Award,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";
import { authClient } from "@/lib/auth-client";

const menuItems = [
  { title: "Dashboard", href: "/student-dashboard", icon: LayoutDashboard },
  { title: "My Profile", href: "/student-profile", icon: User },
  { title: "Results", href: "/student-dashboard/results", icon: Award },
  { title: "Payment History", href: "/student-dashboard/payments", icon: Banknote },
  { title: "Attendance", href: "/student-dashboard/attendance", icon: ClipboardCheck },
  { title: "Diary", href: "/student-dashboard/diary", icon: NotebookPen, },
  { title: "Homework", href: "/student-dashboard/homework", icon: ListTodo },
  { title: "Activities", href: "/student-dashboard/activities", icon: Trophy },
  { title: "Notices", href: "/student-dashboard/notices", icon: Bell },
  { title: "Settings", href: "/student-dashboard/settings", icon: Settings },
];

const pageTitles = {
  "/student-dashboard": "Student Dashboard",
  "/student-dashboard/results": "My Results",
  "/student-dashboard/payments": "Payment History",
  "/student-dashboard/attendance": "Attendance",
  "/student-dashboard/diary": "Diary",
  "/student-dashboard/homework": "Homework",
  "/student-dashboard/activities": "Activities",
  "/student-dashboard/notices": "Notices",
  "/student-dashboard/leaves": "Leave Application",
  "/student-dashboard/settings": "Settings",
};

const StudentDashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Logged-in student identity from the Better Auth session (no extra profile request)
  const { data: session } = authClient.useSession();
  const userName = session?.user?.name || "Student";
  const userInitial = userName.trim().charAt(0).toUpperCase() || "S";

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menuItems={menuItems}
        homeHref="/student-dashboard"
        panelLabel="Student Panel"
      />
      <div className="min-w-0 lg:pl-72">
        <Header
          onMenuClick={() => setIsSidebarOpen(true)}
          pageTitles={pageTitles}
          subtitle="Welcome to School Diary Student Panel"
          userName={userName}
          userRole="Student"
          userInitial={userInitial}
        />
        <main className="mx-auto w-full max-w-[1600px] p-4 pb-12 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default StudentDashboardLayout;
