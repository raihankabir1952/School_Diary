"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  GraduationCap,
  BookOpen,
  School,
  ClipboardCheck,
  CalendarDays,
  FileText,
  Bell,
  Settings,
  LogOut,
  X,
  Banknote,
  Link2,
  ClipboardList,
  Award,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

const defaultMenuItems = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "User Management", href: "/dashboard/users", icon: Users },
  {title: "Activity Coordinators",href: "/dashboard/coordinators",icon: UserPlus,},
  { title: "Students", href: "/dashboard/students", icon: GraduationCap },
  { title: "Parent – Student Links", href: "/dashboard/parent-students", icon: Link2 },
  { title: "Payment Collection", href: "/dashboard/payments", icon: Banknote },
  { title: "Teachers", href: "/dashboard/teachers", icon: School },
  { title: "Classes & Sections", href: "/dashboard/classes", icon: BookOpen },
  { title: "Subjects", href: "/dashboard/subjects", icon: BookOpen },
  { title: "Class Subjects", href: "/dashboard/class-subjects", icon: Link2 },
  { title: "Class Routine", href: "/dashboard/routines", icon: CalendarDays },
  { title: "Exams", href: "/dashboard/exams", icon: ClipboardList },
  { title: "Results", href: "/dashboard/results", icon: Award },
  { title: "Academic Years", href: "/dashboard/academic-years", icon: CalendarDays },
  { title: "Attendance", href: "/dashboard/attendance", icon: ClipboardCheck },
  { title: "Leave Applications", href: "/dashboard/leaves", icon: CalendarDays },
  { title: "Diary Management", href: "/dashboard/diary", icon: FileText },
  { title: "Activities", href: "/dashboard/activities", icon: CalendarDays },
  { title: "Notice Board", href: "/dashboard/notices", icon: Bell },
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
];

const Sidebar = ({
  isOpen,
  onClose,
  menuItems = defaultMenuItems,
  homeHref = "/dashboard",
}) => {
  const pathname = usePathname();
  const router = useRouter();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Logout
  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      const { error } = await authClient.signOut();

      if (error) {
        toast.error(error.message || "Logout failed.");
        return;
      }

      onClose?.();

      toast.success("Logged out successfully!");

      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#03263c] text-white transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="relative flex h-28 shrink-0 items-center justify-center border-b border-white/10 px-6">
          <Link
            href={homeHref}
            onClick={onClose}
            className="flex items-center justify-center"
          >
            <Image
              src="/images/logo-icon.png"
              alt="School Diary Logo"
              width={100}
              height={100}
              priority
              className="h-24 w-24 object-contain"
            />
          </Link>

          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg p-2 text-white hover:bg-white/10 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={22} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
          <p className="mb-4 px-3 text-xs font-bold uppercase tracking-widest text-indigo-300">
            Main Menu
          </p>

          {menuItems.map((item) => {
            const Icon = item.icon;

            // Pages that do not exist yet: render a non-navigable
            // "Coming Soon" item instead of a link (opt-in per item,
            // existing menus without the flag are unaffected).
            if (item.comingSoon) {
              return (
                <div
                  key={item.href}
                  aria-disabled="true"
                  title={`${item.title} — Coming Soon`}
                  className="flex cursor-not-allowed items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-indigo-200/50"
                >
                  <Icon size={19} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-200">
                    Coming Soon
                  </span>
                </div>
              );
            }

            const isActive =
              pathname === item.href ||
              (item.href !== homeHref && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-white text-[#3730A3] shadow-lg"
                    : "text-indigo-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.title}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-indigo-100 transition hover:bg-red-500/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut size={19} />
            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;