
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
  Sparkles,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

const defaultMenuItems = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    title: "AI Assistant",
    href: "/dashboard/ai-assistant",
    icon: Sparkles,
    featured: true,
  },
  {
    title: "User Management",
    href: "/dashboard/users",
    icon: Users,
    comingSoon: true,
  },
  {
    title: "Activity Coordinators",
    href: "/dashboard/coordinators",
    icon: UserPlus,
  },
  { title: "Students", href: "/dashboard/students", icon: GraduationCap },
  {
    title: "Parent – Student Links",
    href: "/dashboard/parent-students",
    icon: Link2,
  },
  {
    title: "Payment Collection",
    href: "/dashboard/payments",
    icon: Banknote,
  },
  { title: "Teachers", href: "/dashboard/teachers", icon: School },
  { title: "Classes & Sections", href: "/dashboard/classes", icon: BookOpen },
  { title: "Subjects", href: "/dashboard/subjects", icon: BookOpen },
  {
    title: "Class Subjects",
    href: "/dashboard/class-subjects",
    icon: Link2,
  },
  {
    title: "Class Routine",
    href: "/dashboard/routines",
    icon: CalendarDays,
  },
  { title: "Exams", href: "/dashboard/exams", icon: ClipboardList },
  { title: "Results", href: "/dashboard/results", icon: Award },
  {
    title: "Academic Years",
    href: "/dashboard/academic-years",
    icon: CalendarDays,
  },
  {
    title: "Attendance",
    href: "/dashboard/attendance",
    icon: ClipboardCheck,
  },
  {
    title: "Leave Applications",
    href: "/dashboard/leaves",
    icon: CalendarDays,
  },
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
  panelLabel = "Admin Panel",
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
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-gradient-to-b from-[#1B1745] via-[#1E1B4B] to-[#2A2468] text-white shadow-2xl shadow-indigo-950/20 transition-transform duration-300 ease-out lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="relative flex h-20 shrink-0 items-center gap-3 border-b border-white/10 px-4">
          <Link
            href={homeHref}
            onClick={onClose}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-lg shadow-indigo-950/25">
              <Image
                src="/images/logo-icon.png"
                alt="School Diary Logo"
                width={44}
                height={44}
                priority
                className="h-full w-full object-contain"
              />
            </span>

            <span className="min-w-0">
              <span className="block truncate text-base font-bold tracking-tight text-white">
                School Diary
              </span>
              <span className="mt-0.5 block truncate text-[11px] font-semibold uppercase tracking-wider text-indigo-300/80">
                {panelLabel}
              </span>
            </span>
          </Link>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-indigo-100 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-300 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="dashboard-sidebar-scroll flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-indigo-300/70">
            Navigation
          </p>

          <div className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;

              // Featured AI Assistant
              if (item.featured) {
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? "page" : undefined}
                    className={`group relative flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-3 text-sm font-semibold outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-violet-300 ${
                      isActive
                        ? "border-violet-300/40 bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow-lg shadow-violet-950/40"
                        : "border-violet-300/20 bg-gradient-to-r from-violet-500/20 via-indigo-500/20 to-fuchsia-500/10 text-white shadow-md shadow-indigo-950/20 hover:border-violet-300/50 hover:from-violet-500/35 hover:via-indigo-500/35 hover:to-fuchsia-500/20"
                    }`}
                  >
                    <span className="absolute -right-5 -top-7 h-20 w-20 rounded-full bg-violet-400/15 blur-2xl transition group-hover:bg-violet-300/30" />

                    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/15 text-violet-100 shadow-inner">
                      <Sparkles
                        size={20}
                        className="transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110"
                      />
                    </span>

                    <span className="relative min-w-0 flex-1">
                      <span className="block">AI Assistant</span>
                      <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.16em] text-violet-200/80">
                        Your smart school helper
                      </span>
                    </span>

                    <span className="relative shrink-0 rounded-full border border-white/20 bg-white/15 px-2 py-1 text-[8px] font-bold tracking-wider text-white">
                      AI POWERED
                    </span>
                  </Link>
                );
              }

              // Coming Soon Items
              if (item.comingSoon) {
                return (
                  <div
                    key={item.href}
                    aria-disabled="true"
                    title={`${item.title} — Coming Soon`}
                    className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-indigo-200/45"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5">
                      <Icon size={17} className="shrink-0" />
                    </span>

                    <span className="min-w-0 flex-1 truncate">
                      {item.title}
                    </span>

                    <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-indigo-200/70">
                      Soon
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
                  aria-current={isActive ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-indigo-300 ${
                    isActive
                      ? "bg-white text-[#3730A3] shadow-lg shadow-indigo-950/25"
                      : "text-indigo-100/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                      isActive
                        ? "bg-indigo-50 text-[#3730A3]"
                        : "bg-white/5 text-indigo-200 group-hover:bg-white/10 group-hover:text-white"
                    }`}
                  >
                    <Icon size={17} />
                  </span>

                  <span className="min-w-0 flex-1 truncate">
                    {item.title}
                  </span>

                  {isActive && (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3730A3]" />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Logout */}
        <div className="shrink-0 border-t border-white/10 p-3">
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-indigo-100/80 transition hover:bg-red-500/15 hover:text-red-100 focus-visible:ring-2 focus-visible:ring-red-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5">
              <LogOut size={17} />
            </span>

            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
