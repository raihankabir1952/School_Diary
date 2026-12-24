"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

const ConditionalLayout = ({ children }) => {
  const pathname = usePathname();

  const isDashboard = pathname.startsWith("/dashboard");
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