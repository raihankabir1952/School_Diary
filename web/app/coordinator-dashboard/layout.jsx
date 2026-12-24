"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  Trophy,
  CalendarPlus,
  ListChecks,
  Megaphone,
  Users,
  ClipboardCheck,
  Settings,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";

const menuItems = [
  { title: "Dashboard", href: "/coordinator-dashboard", icon: LayoutDashboard },
  { title: "Activities", href: "/coordinator-dashboard/activities", icon: Trophy },
  { title: "Create Activity", href: "/coordinator-dashboard/activities/create", icon: CalendarPlus },
  { title: "Manage Activities", href: "/coordinator-dashboard/activities/manage", icon: ListChecks },
  { title: "Notice Board", href: "/coordinator-dashboard/notices", icon: Megaphone },
  { title: "Participants", href: "/coordinator-dashboard/participants", icon: Users },
  { title: "Attendance", href: "/coordinator-dashboard/attendance", icon: ClipboardCheck },
  { title: "Settings", href: "/coordinator-dashboard/settings", icon: Settings },
];

const pageTitles = {
  "/coordinator-dashboard": "Activity Coordinator Dashboard",
  "/coordinator-dashboard/activities": "Activities",
  "/coordinator-dashboard/activities/create": "Create Activity",
  "/coordinator-dashboard/activities/manage": "Manage Activities",
  "/coordinator-dashboard/notices": "Notice Board",
  "/coordinator-dashboard/participants": "Participants",
  "/coordinator-dashboard/attendance": "Attendance",
  "/coordinator-dashboard/settings": "Settings",
};

const CoordinatorDashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menuItems={menuItems}
        homeHref="/coordinator-dashboard"
      />
      <div className="lg:pl-72">
        <Header
          onMenuClick={() => setIsSidebarOpen(true)}
          pageTitles={pageTitles}
          subtitle="Welcome to School Diary Coordinator Panel"
          userName="Tanvir Hasan"
          userRole="Activity Coordinator"
          userInitial="T"
        />
        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
};

export default CoordinatorDashboardLayout;
