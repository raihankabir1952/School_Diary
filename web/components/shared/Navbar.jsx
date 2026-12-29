
"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  X,
  ArrowUpRight,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  UserCircle,
  Sparkles,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import NotificationBell from "@/components/dashboard/NotificationBell";
import { toast } from "sonner";

// Guest Navigation
const guestNavLinks = [
  { name: "Home", href: "/" },
  { name: "Notice Board", href: "/notices" },
  { name: "Activities", href: "/activities" },
  { name: "About Us", href: "/about" },
  { name: "Contact", href: "/contact" },
];

// Logged-in Navigation
const userNavLinks = [
  { name: "Home", href: "/" },
  { name: "Notice Board", href: "/notices" },
  { name: "Activities", href: "/activities" },
];

// Dashboard Routes
const dashboardRoutes = {
  ADMIN: "/dashboard",
  TEACHER: "/teacher-dashboard",
  STUDENT: "/student-dashboard",
  PARENT: "/parent-dashboard",
  ACTIVITY_COORDINATOR: "/coordinator-dashboard",
};

// Profile Routes
const profileRoutes = {
  ADMIN: "/profile",
  TEACHER: "/teacher-profile",
  STUDENT: "/student-profile",
  PARENT: "/parent-dashboard/profile",
  ACTIVITY_COORDINATOR: "/coordinator-profile",
};

// Greeting
const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  if (hour >= 17 && hour < 21) return "Good Evening";

  return "Welcome Back";
};

const focusRingClassName =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2";

const Navbar = () => {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { data: session, isPending } = authClient.useSession();

  const user = session?.user;

  const dashboardRoute = dashboardRoutes[user?.userRole];
  const profileRoute = profileRoutes[user?.userRole] || "/";

  const navLinks = user ? userNavLinks : guestNavLinks;

  const firstName = user?.name?.split(" ")[0] || "User";
  const avatarLetter = user?.name?.charAt(0)?.toUpperCase() || "U";

  const userRole =
    user?.userRole
      ?.replaceAll("_", " ")
      ?.toLowerCase()
      ?.replace(/\b\w/g, (char) => char.toUpperCase()) || "User";

  const closeMenus = () => {
    setIsOpen(false);
    setIsDropdownOpen(false);
  };

  // Logout
  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      const { error } = await authClient.signOut();

      if (error) {
        toast.error(error.message || "Logout failed.");
        return;
      }

      closeMenus();
      toast.success("Logged out successfully!");

      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Profile Avatar
  const renderAvatar = () => (
    <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#3730A3] to-[#6366F1] text-sm font-bold text-white shadow-md">
      {user?.image ? (
        <Image
          src={user.image}
          alt={user?.name || "Profile"}
          width={36}
          height={36}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        avatarLetter
      )}

      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
    </div>
  );

  // Profile Dropdown
  const renderUserDropdown = (mobile = false) => (
    <div className={`relative ${mobile ? "w-full" : ""}`}>
      <button
        type="button"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        aria-haspopup="menu"
        aria-expanded={isDropdownOpen}
        className={`flex items-center gap-2 rounded-full border border-indigo-100 bg-white p-1.5 pr-3 transition hover:border-indigo-200 hover:bg-indigo-50/60 ${focusRingClassName} ${
          mobile ? "w-full justify-between" : ""
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          {renderAvatar()}

          <div className="max-w-[105px] text-left">
            <p className="truncate text-sm font-bold text-gray-800">
              {user?.name}
            </p>

            <p className="truncate text-[11px] font-medium text-indigo-600">
              {userRole}
            </p>
          </div>
        </div>

        <ChevronDown
          size={16}
          className={`shrink-0 text-gray-400 transition-transform ${
            isDropdownOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isDropdownOpen && (
        <div
          className={`overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-2xl shadow-indigo-200/40 ${
            mobile
              ? "relative mt-2 w-full"
              : "absolute right-0 top-full z-[60] mt-2 w-[280px] max-w-[calc(100vw-2rem)]"
          }`}
        >
          {/* Account Information */}
          <div className="bg-gradient-to-br from-[#3730A3] to-[#4F46E5] px-5 py-5 text-white">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/30 bg-white/20 text-lg font-bold text-white">
                {user?.image ? (
                  <Image
                    src={user.image}
                    alt={user?.name || "Profile"}
                    width={48}
                    height={48}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                ) : (
                  avatarLetter
                )}
              </div>

              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2 text-indigo-100">
                  <Sparkles size={15} />
                  <span className="text-xs">Your Account</span>
                </div>

                <h3 className="truncate text-base font-bold">
                  {user?.name}
                </h3>
              </div>
            </div>

            <p className="truncate text-xs text-indigo-100">
              {user?.email}
            </p>
          </div>

          <div className="p-2">
            {/* Dashboard */}
            {dashboardRoute && (
              <Link
                href={dashboardRoute}
                onClick={closeMenus}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-gray-700 transition hover:bg-indigo-50 hover:text-[#3730A3] ${focusRingClassName}`}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-[#3730A3]">
                  <LayoutDashboard size={19} />
                </div>

                My Dashboard
              </Link>
            )}

            {/* Profile */}
            <Link
              href={profileRoute}
              onClick={closeMenus}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-gray-700 transition hover:bg-indigo-50 hover:text-[#3730A3] ${focusRingClassName}`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-[#3730A3]">
                <UserCircle size={19} />
              </div>

              My Profile
            </Link>

            <div className="my-1 border-t border-gray-100" />

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50 ${focusRingClassName}`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50">
                <LogOut size={18} />
              </div>

              {isLoggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <nav className="border-b border-indigo-100/80 bg-white/90 shadow-[0_8px_30px_rgba(55,48,163,0.08)] backdrop-blur-2xl">

        {/* Main Navbar */}
        <div className="relative mx-auto flex min-h-[82px] max-w-[1500px] items-center gap-3 px-4 sm:px-6 lg:min-h-[96px] lg:px-8">

          {/* Logo */}
          <Link
            href="/"
            onClick={closeMenus}
            className={`relative z-20 flex shrink-0 items-center rounded-xl ${focusRingClassName}`}
            aria-label="School Diary Home"
          >
            <Image
              src="/images/logo.png"
              alt="School Diary"
              width={400}
              height={140}
              priority
              className="h-16 w-auto max-w-[200px] object-contain sm:h-[74px] sm:max-w-[240px] lg:h-[86px] lg:max-w-[270px] xl:h-[100px] xl:max-w-[320px]"
              sizes="(max-width: 640px) 200px, (max-width: 1024px) 270px, 320px"
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-4 rounded-full border border-indigo-100/70 bg-indigo-50/50 px-4 py-2 lg:flex xl:gap-6 xl:px-5">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className={`group relative whitespace-nowrap rounded-md py-1.5 text-[13px] font-semibold text-gray-600 transition-colors hover:text-[#3730A3] xl:text-sm ${focusRingClassName}`}
              >
                {link.name}

                <span className="absolute bottom-0 left-1/2 h-[2px] w-0 -translate-x-1/2 rounded-full bg-[#F59E0B] transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </div>

          {/* Right Section */}
          <div className="relative z-20 ml-auto flex shrink-0 items-center gap-3">

            {/* Welcome */}
            {user && !isPending && (
              <div className="hidden items-center gap-2 xl:flex">
                <Sparkles size={17} className="shrink-0 text-amber-500" />

                <div className="whitespace-nowrap">
                  <p className="text-sm font-extrabold text-gray-800">
                    {getGreeting()}, {firstName}!
                  </p>

                  <p className="text-[10px] text-gray-500">
                    Welcome to School Diary
                  </p>
                </div>
              </div>
            )}

            {/* Desktop Notifications (signed-in users only) */}
            {!isPending && user && (
              <div className="hidden lg:block">
                <NotificationBell />
              </div>
            )}

            {/* Desktop Login / Profile */}
            <div className="hidden lg:block">
              {isPending ? (
                <div className="h-10 w-28 animate-pulse rounded-full bg-indigo-50" />
              ) : user ? (
                renderUserDropdown()
              ) : (
                <Link
                  href="/login"
                  className={`group flex items-center gap-2 rounded-full bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-[#312E81] ${focusRingClassName}`}
                >
                  Login
                  <ArrowUpRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                  />
                </Link>
              )}
            </div>

            {/* Menu Toggle */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(!isOpen);
                setIsDropdownOpen(false);
              }}
              className={`flex shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50/70 p-2.5 text-[#3730A3] transition hover:bg-indigo-100 lg:hidden ${focusRingClassName}`}
              aria-label={isOpen ? "Close menu" : "Open menu"}
              aria-expanded={isOpen}
              aria-controls="mobile-nav-menu"
            >
              {isOpen ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>

        {/* Expanded Navigation Menu */}
        {isOpen && (
          <div
            id="mobile-nav-menu"
            className="max-h-[calc(100dvh-82px)] overflow-y-auto border-t border-indigo-100 bg-white/95 px-4 py-4 shadow-xl shadow-indigo-100/30 backdrop-blur-xl sm:px-6 lg:hidden"
          >
            <div className="mx-auto flex max-w-[1500px] flex-col gap-1">

              {/* Navigation Links */}
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={closeMenus}
                  className={`rounded-xl px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-indigo-50 hover:text-[#3730A3] ${focusRingClassName}`}
                >
                  {link.name}
                </Link>
              ))}

              {/* User Section */}
              {!isPending && user ? (
                <div className="mt-3 flex flex-col gap-3 border-t border-indigo-100 pt-4">

                  {/* Mobile Welcome */}
                  <div className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-50 to-indigo-100/60 p-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                      <Sparkles size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-gray-800">
                        {getGreeting()}, {firstName}!
                      </p>

                      <p className="text-xs text-gray-500">
                        Welcome to School Diary
                      </p>
                    </div>
                  </div>

                  {renderUserDropdown(true)}
                </div>
              ) : !isPending && !user ? (
                <Link
                  href="/login"
                  onClick={closeMenus}
                  className={`mt-3 flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 ${focusRingClassName}`}
                >
                  Login
                  <ArrowUpRight size={18} />
                </Link>
              ) : null}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
