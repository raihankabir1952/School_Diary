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
  Loader2,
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

const ADMIN_GROUP_ORDER = [
  "Overview",
  "People",
  "Finance",
  "Academics",
  "School Life",
  "System",
];

const ADMIN_GROUP_BY_HREF = {
  "/dashboard": "Overview",
  "/dashboard/ai-assistant": "Overview",
  "/dashboard/users": "People",
  "/dashboard/coordinators": "People",
  "/dashboard/students": "People",
  "/dashboard/parent-students": "People",
  "/dashboard/teachers": "People",
  "/dashboard/payments": "Finance",
  "/dashboard/classes": "Academics",
  "/dashboard/subjects": "Academics",
  "/dashboard/class-subjects": "Academics",
  "/dashboard/routines": "Academics",
  "/dashboard/exams": "Academics",
  "/dashboard/results": "Academics",
  "/dashboard/academic-years": "Academics",
  "/dashboard/attendance": "Academics",
  "/dashboard/leaves": "Academics",
  "/dashboard/diary": "School Life",
  "/dashboard/activities": "School Life",
  "/dashboard/notices": "School Life",
  "/dashboard/settings": "System",
};

const groupMenuItems = (items, isDefaultMenu) => {
  if (!isDefaultMenu) {
    return [{ label: "Navigation", items }];
  }

  const groups = ADMIN_GROUP_ORDER.map((label) => ({
    label,
    items: items.filter(
      (item) => (ADMIN_GROUP_BY_HREF[item.href] || "System") === label
    ),
  })).filter((group) => group.items.length > 0);

  return groups;
};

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

  const menuGroups = groupMenuItems(menuItems, menuItems === defaultMenuItems);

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
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        aria-label="Dashboard navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col overflow-hidden border-r border-white/[0.07] bg-[#15133B] text-white shadow-[24px_0_60px_-40px_rgba(21,19,59,0.65)] transition-transform duration-300 ease-out lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="relative flex h-20 shrink-0 items-center gap-3 border-b border-white/[0.07] px-4">
          <Link
            href={homeHref}
            onClick={onClose}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.65)] ring-1 ring-white/20">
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
              <span className="block truncate text-[15px] font-semibold tracking-tight text-white">
                School Diary
              </span>
              <span className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-200/60">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.12)]"
                  aria-hidden="true"
                />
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
          {menuGroups.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              <p className="mb-2 flex items-center gap-2 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-200/40">
                {group.label}
                <span
                  className="h-px flex-1 bg-gradient-to-r from-white/[0.08] to-transparent"
                  aria-hidden="true"
                />
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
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
                        className={`group relative flex items-center gap-3 overflow-hidden rounded-xl border px-2.5 py-2.5 outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-violet-300 ${
                          isActive
                            ? "border-white/25 bg-white text-[#2E2A8C] shadow-[0_14px_30px_-18px_rgba(0,0,0,0.55)]"
                            : "border-indigo-400/20 bg-indigo-400/[0.08] text-indigo-50 hover:border-indigo-300/35 hover:bg-indigo-400/[0.14]"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                            isActive
                              ? "bg-indigo-50 text-[#3730A3]"
                              : "bg-indigo-400/15 text-indigo-200 group-hover:text-white"
                          }`}
                        >
                          <Sparkles size={17} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">
                            {item.title}
                          </span>
                          <span
                            className={`mt-0.5 block truncate text-[10px] ${
                              isActive
                                ? "text-indigo-500/80"
                                : "text-indigo-200/55"
                            }`}
                          >
                            Smart school helper
                          </span>
                        </span>

                        <span
                          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                            isActive
                              ? "bg-indigo-50 text-[#3730A3]"
                              : "border border-indigo-300/20 bg-white/[0.06] text-indigo-100/80"
                          }`}
                        >
                          AI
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
                        className="flex cursor-not-allowed items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-medium text-indigo-200/35"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.03]">
                          <Icon size={17} className="shrink-0" />
                        </span>

                        <span className="min-w-0 flex-1 truncate">
                          {item.title}
                        </span>

                        <span className="shrink-0 rounded-md border border-white/[0.06] bg-white/[0.04] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-indigo-200/50">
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
                      className={`group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-medium outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-indigo-300 ${
                        isActive
                          ? "bg-white text-[#2E2A8C] shadow-[0_14px_30px_-18px_rgba(0,0,0,0.55)]"
                          : "text-indigo-100/70 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                          isActive
                            ? "bg-indigo-50 text-[#3730A3]"
                            : "bg-white/[0.04] text-indigo-200/70 group-hover:bg-white/[0.08] group-hover:text-white"
                        }`}
                      >
                        <Icon size={17} />
                      </span>

                      <span className="min-w-0 flex-1 truncate">
                        {item.title}
                      </span>

                      {isActive && (
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3730A3]"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Logout */}
        <div className="shrink-0 border-t border-white/[0.07] p-3">
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-medium text-indigo-100/70 transition hover:bg-rose-500/15 hover:text-rose-100 focus-visible:ring-2 focus-visible:ring-rose-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04]">
              {isLoggingOut ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <LogOut size={17} />
              )}
            </span>

            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
