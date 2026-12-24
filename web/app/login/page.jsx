
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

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
            // Login with email and password
            const { error } = await authClient.signIn.email({
                email,
                password,
            });

            if (error) {
                const message = error.message || "Invalid email or password.";

                setError(message);
                toast.error(message);
                return;
            }

            // Get logged-in user session
            const { data: sessionData, error: sessionError } =
                await authClient.getSession();

            if (sessionError || !sessionData?.user) {
                toast.error("Unable to retrieve user session.");
                await authClient.signOut();
                return;
            }

            // Get user role
            const userRole = sessionData.user.userRole;
            console.log("Logged in user:", sessionData.user);
            console.log("User Role:", sessionData.user.userRole);

            // Role-based dashboard routes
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
            const message = "Something went wrong. Please try again.";

            setError(message);
            toast.error(message);

        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#F8F7FF] px-5 py-12">
            <div className="w-full max-w-md pt-10">

                {/* Logo */}
                <div className="mb-9 flex justify-center">
                    <Image
                        src="/images/logo-icon.png"
                        alt="School Diary Logo"
                        width={120}
                        height={120}
                        priority
                        className="h-[110px] w-[110px] object-contain"
                    />
                </div>

                {/* Login Card */}
                <div className="rounded-3xl border border-indigo-100 bg-white p-7 shadow-xl shadow-indigo-100/50 sm:p-9">

                    <div className="mb-8 text-center">
                        <h1 className="text-2xl font-extrabold text-gray-900">
                            Welcome Back!
                        </h1>
                        <p className="mt-2 text-sm text-gray-500">
                            Sign in to access your school dashboard.
                        </p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-5">

                        {/* Email */}
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-700">
                                Email Address
                            </label>

                            <div className="flex items-center rounded-xl border border-gray-200 bg-gray-50 px-4 transition focus-within:border-[#3730A3] focus-within:ring-2 focus-within:ring-indigo-100">
                                <Mail size={19} className="text-gray-400" />

                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email"
                                    required
                                    className="w-full bg-transparent px-3 py-3.5 text-sm outline-none placeholder:text-gray-400"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-700">
                                Password
                            </label>

                            <div className="flex items-center rounded-xl border border-gray-200 bg-gray-50 px-4 transition focus-within:border-[#3730A3] focus-within:ring-2 focus-within:ring-indigo-100">
                                <LockKeyhole size={19} className="text-gray-400" />

                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    required
                                    className="w-full bg-transparent px-3 py-3.5 text-sm outline-none placeholder:text-gray-400"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="text-gray-400 transition hover:text-[#3730A3]"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                                </button>
                            </div>
                        </div>

                        {/* Remember & Forgot */}
                        <div className="flex items-center justify-between gap-3 text-sm">
                            <label className="flex items-center gap-2 text-gray-600">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 accent-[#3730A3]"
                                />
                                Remember me
                            </label>

                            <Link
                                href="/forgot-password"
                                className="font-semibold text-[#3730A3] transition hover:text-[#F59E0B]"
                            >
                                Forgot Password?
                            </Link>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                {error}
                            </p>
                        )}

                        {/* Login Button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full rounded-xl bg-[#3730A3] py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition duration-300 hover:-translate-y-0.5 hover:bg-[#312E81] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isLoading ? "Signing In..." : "Sign In"}
                        </button>
                    </form>

                    <div className="my-7 border-t border-gray-100" />

                    {/* New User */}
                    <div className="text-center">
                        <p className="text-sm font-semibold text-gray-700">
                            New to School Diary?
                        </p>

                        <p className="mt-2 text-xs leading-6 text-gray-500">
                            Contact your school administrator to get your login credentials.
                        </p>
                    </div>

                    <p className="mt-6 text-center text-xs text-gray-400">
                        Secure access for authorized school members only.
                    </p>
                </div>

                {/* Back to Home */}
                <div className="mt-7 text-center">
                    <Link
                        href="/"
                        className="text-sm font-semibold text-gray-500 transition hover:text-[#3730A3]"
                    >
                        ← Back to Home
                    </Link>
                </div>

            </div>
        </main>
    );
};

export default LoginPage;
