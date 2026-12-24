"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  NotebookPen,
  ClipboardCheck,
  ListTodo,
  Trophy,
  CalendarDays,
  Bell,
  Settings,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";

const menuItems = [
  { title: "Dashboard", href: "/student-dashboard", icon: LayoutDashboard },
  { title: "My Diary", href: "/student-dashboard/diary", icon: NotebookPen },
  { title: "Attendance", href: "/student-dashboard/attendance", icon: ClipboardCheck },
  { title: "Homework", href: "/student-dashboard/homework", icon: ListTodo },
  { title: "Activities", href: "/student-dashboard/activities", icon: Trophy },
  { title: "Leave Applications", href: "/student-dashboard/leaves", icon: CalendarDays },
  { title: "Notice Board", href: "/student-dashboard/notices", icon: Bell },
  { title: "Settings", href: "/student-dashboard/settings", icon: Settings },
];

const pageTitles = {
  "/student-dashboard": "Student Dashboard",
  "/student-dashboard/diary": "My Diary",
  "/student-dashboard/attendance": "Attendance",
  "/student-dashboard/homework": "Homework",
  "/student-dashboard/activities": "Activities",
  "/student-dashboard/leaves": "Leave Applications",
  "/student-dashboard/notices": "Notice Board",
  "/student-dashboard/settings": "Settings",
};

const StudentDashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menuItems={menuItems}
        homeHref="/student-dashboard"
      />
      <div className="lg:pl-72">
        <Header
          onMenuClick={() => setIsSidebarOpen(true)}
          pageTitles={pageTitles}
          subtitle="Welcome to School Diary Student Panel"
          userName="Ayaan Khan"
          userRole="Student"
          userInitial="A"
        />
        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
};

export default StudentDashboardLayout;
