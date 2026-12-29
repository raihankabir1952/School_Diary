"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    AlertCircle,
    Eye,
    EyeOff,
    Info,
    LockKeyhole,
    Mail,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

const fieldWrapperClassName =
    "flex items-center rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 transition focus-within:border-[#3730A3] focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100";

const fieldInputClassName =
    "w-full min-w-0 bg-transparent px-3 py-2.5 text-sm text-gray-800 outline-none placeholder:text-gray-400";

const LoginPage = () => {
    const router = useRouter();

    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        setError("");
        setIsLoading(true);

        try {
            const { error } = await authClient.signIn.email({
                email,
                password,
            });

            if (error) {
                const message =
                    error.message || "Invalid email or password.";

                setError(message);
                toast.error(message);
                return;
            }

            const { data: sessionData, error: sessionError } =
                await authClient.getSession();

            if (sessionError || !sessionData?.user) {
                toast.error("Unable to retrieve user session.");
                await authClient.signOut();
                return;
            }

            const userRole = sessionData.user.userRole;

            const dashboardRoutes = {
                ADMIN: "/dashboard",
                TEACHER: "/teacher-dashboard",
                STUDENT: "/student-dashboard",
                PARENT: "/parent-dashboard",
                ACTIVITY_COORDINATOR: "/coordinator-dashboard",
            };

            const dashboardRoute = dashboardRoutes[userRole];

            if (!dashboardRoute) {
                toast.error("Your account role is not recognized.");
                await authClient.signOut();
                return;
            }

            toast.success("Welcome back! Login successful.");

            router.push("/");
            router.refresh();

        } catch (err) {
            const message =
                "Something went wrong. Please try again.";

            setError(message);
            toast.error(message);

        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F8F7FF] px-4 py-10 sm:px-6 sm:py-12">

            {/* Decorative Background */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
            >
                <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-indigo-200/40 blur-3xl" />
                <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-indigo-100/70 blur-3xl" />
            </div>

            <div className="relative w-full max-w-md">

                {/* Logo */}
                <div className="mb-6 flex justify-center">
                    <Image
                        src="/images/logo-icon.png"
                        alt="School Diary Logo"
                        width={120}
                        height={120}
                        priority
                        className="h-20 w-20 object-contain sm:h-24 sm:w-24"
                    />
                </div>

                {/* Login Card */}
                <div className="rounded-2xl border border-indigo-100/70 bg-white p-6 shadow-xl shadow-indigo-200/40 sm:p-8">

                    <div className="mb-7 text-center">
                        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                            Welcome Back!
                        </h1>

                        <p className="mt-1.5 text-sm leading-relaxed text-gray-500">
                            Sign in to access your school dashboard.
                        </p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-5">

                        {/* Email */}
                        <div>
                            <label
                                htmlFor="login-email"
                                className="mb-2 block text-sm font-medium text-gray-700"
                            >
                                Email Address
                            </label>

                            <div className={fieldWrapperClassName}>
                                <Mail
                                    size={18}
                                    className="shrink-0 text-gray-400"
                                />

                                <input
                                    id="login-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email"
                                    required
                                    autoComplete="email"
                                    className={fieldInputClassName}
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label
                                htmlFor="login-password"
                                className="mb-2 block text-sm font-medium text-gray-700"
                            >
                                Password
                            </label>

                            <div className={fieldWrapperClassName}>
                                <LockKeyhole
                                    size={18}
                                    className="shrink-0 text-gray-400"
                                />

                                <input
                                    id="login-password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    required
                                    autoComplete="current-password"
                                    className={fieldInputClassName}
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="shrink-0 rounded-lg p-1 text-gray-400 transition hover:text-[#3730A3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-100"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showPassword ? (
                                        <EyeOff size={19} />
                                    ) : (
                                        <Eye size={19} />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Remember & Forgot */}
                        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                            <label className="flex items-center gap-2 text-gray-600">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded accent-[#3730A3]"
                                />
                                Remember me
                            </label>

                            <Link
                                href="/forgot-password"
                                className="font-semibold text-[#3730A3] transition hover:text-[#312E81]"
                            >
                                Forgot Password?
                            </Link>
                        </div>

                        {/* Demo Admin Credentials */}
                        <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-3">
                            <div className="flex items-center gap-2">
                                <Info
                                    size={15}
                                    className="shrink-0 text-[#3730A3]"
                                />

                                <p className="text-xs font-semibold text-[#3730A3]">
                                    Demo Admin Access
                                </p>
                            </div>

                            <p className="mt-1.5 text-xs text-gray-600">
                                Email: admin.test@schooldiary.com
                            </p>

                            <p className="mt-1 text-xs text-gray-600">
                                Password: 12345678
                            </p>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div
                                role="alert"
                                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                            >
                                <AlertCircle
                                    size={17}
                                    className="mt-0.5 shrink-0"
                                />

                                <span className="min-w-0 break-words">
                                    {error}
                                </span>
                            </div>
                        )}

                        {/* Login Button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-[#312E81] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isLoading ? (
                                <>
                                    <span className="animate-spin">
                                        <svg
                                            className="h-5 w-5"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                        >
                                            <circle
                                                cx="12"
                                                cy="12"
                                                r="10"
                                                stroke="currentColor"
                                                strokeWidth="4"
                                                className="opacity-25"
                                            />
                                            <path
                                                fill="currentColor"
                                                className="opacity-75"
                                                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                                            />
                                        </svg>
                                    </span>
                                    Signing in...
                                </>
                            ) : (
                                "Sign In"
                            )}
                        </button>
                    </form>
                </div>

                {/* Back to Home */}
                <div className="mt-6 text-center">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#3730A3]"
                    >
                        <span>←</span>
                        Back to Home
                    </Link>
                </div>
            </div>
        </main>
    );
};

export default LoginPage;