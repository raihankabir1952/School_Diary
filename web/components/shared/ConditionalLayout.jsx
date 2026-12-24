"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

const ConditionalLayout = ({ children }) => {
  const pathname = usePathname();

  const dashboardRoutes = [
    "/dashboard",
    "/teacher-dashboard",
    "/student-dashboard",
    "/parent-dashboard",
    "/coordinator-dashboard",
  ];
  const isDashboard = dashboardRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isLogin = pathname.startsWith("/login");

  return (
    <>
      {!isDashboard && !isLogin && <Navbar />}

      <main className="flex-1">
        {children}
      </main>

      {!isDashboard && !isLogin && <Footer />}
    </>
  );
};

export default ConditionalLayout;