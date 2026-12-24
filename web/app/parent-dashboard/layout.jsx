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
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";

const menuItems = [
  { title: "Dashboard", href: "/parent-dashboard", icon: LayoutDashboard },
  { title: "My Children", href: "/parent-dashboard/children", icon: Baby },
  { title: "Child's Diary", href: "/parent-dashboard/diary", icon: NotebookPen },
  { title: "Attendance", href: "/parent-dashboard/attendance", icon: ClipboardCheck },
  { title: "Homework", href: "/parent-dashboard/homework", icon: ListTodo },
  { title: "Activities", href: "/parent-dashboard/activities", icon: Trophy },
  { title: "Leave Applications", href: "/parent-dashboard/leaves", icon: CalendarDays },
  { title: "Notice Board", href: "/parent-dashboard/notices", icon: Bell },
  { title: "Settings", href: "/parent-dashboard/settings", icon: Settings },
];

const pageTitles = {
  "/parent-dashboard": "Parent Dashboard",
  "/parent-dashboard/children": "My Children",
  "/parent-dashboard/diary": "Child's Diary",
  "/parent-dashboard/attendance": "Attendance",
  "/parent-dashboard/homework": "Homework",
  "/parent-dashboard/activities": "Activities",
  "/parent-dashboard/leaves": "Leave Applications",
  "/parent-dashboard/notices": "Notice Board",
  "/parent-dashboard/settings": "Settings",
};

const ParentDashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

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
          userName="Farhana Khan"
          userRole="Parent"
          userInitial="F"
        />
        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
};

export default ParentDashboardLayout;
