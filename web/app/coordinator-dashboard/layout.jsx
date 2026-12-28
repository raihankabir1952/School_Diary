
"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  Trophy,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";
import { authClient } from "@/lib/auth-client";

const menuItems = [
  {
    title: "Dashboard",
    href: "/coordinator-dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Activities",
    href: "/coordinator-dashboard/activities",
    icon: Trophy,
  },
];

const pageTitles = {
  "/coordinator-dashboard": "Activity Coordinator Dashboard",
  "/coordinator-dashboard/activities": "Activities",
  "/coordinator-dashboard/activities/create": "Create Activity",
  "/coordinator-dashboard/activities/manage": "Manage Activities",
};

const CoordinatorDashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const { data: session } = authClient.useSession();

  const userName = session?.user?.name || "Activity Coordinator";
  const userInitial = userName.trim().charAt(0).toUpperCase() || "A";

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menuItems={menuItems}
        homeHref="/coordinator-dashboard"
        panelLabel="Coordinator Panel"
      />

      <div className="min-w-0 lg:pl-72">
        <Header
          onMenuClick={() => setIsSidebarOpen(true)}
          pageTitles={pageTitles}
          subtitle="Welcome to School Diary Coordinator Panel"
          userName={userName}
          userRole="Activity Coordinator"
          userInitial={userInitial}
        />

        <main className="mx-auto w-full max-w-[1600px] p-4 pb-12 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default CoordinatorDashboardLayout;
