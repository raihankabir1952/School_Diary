"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";

const DashboardLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();
  const isAiAssistant = pathname?.startsWith("/dashboard/ai-assistant");

  return (
    <div className="admin-shell relative min-h-screen bg-[#F8F7FF]">
      {/* Subtle ambient wash keeps the workspace light without heavy gradients. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-0 h-[420px] bg-[radial-gradient(ellipse_at_top_left,rgba(224,231,255,0.55),transparent_62%)]"
      />

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        panelLabel="Admin Panel"
      />

      <div className="relative min-w-0 lg:pl-72">
        <Header onMenuClick={() => setIsSidebarOpen(true)} />

        <main
          className={`admin-main mx-auto w-full max-w-[1600px] px-4 pb-14 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pt-7 ${
            isAiAssistant ? "" : "admin-ui"
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
