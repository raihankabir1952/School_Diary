
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  User,
  LockKeyhole,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  Copy,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { PageHeader } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
export default function CoordinatorsPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    temporaryPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      toast.error("Coordinator name is required.");
      return;
    }

    if (form.temporaryPassword.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL}/api/users/coordinators`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: form.name.trim(),
            temporaryPassword: form.temporaryPassword,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to create coordinator."
        );
      }

      setSuccessInfo({
        name: result.data.name,
        loginEmail: result.data.loginEmail,
        temporaryPassword: form.temporaryPassword,
      });

      setForm({
        name: "",
        temporaryPassword: "",
      });

      toast.success("Coordinator account created successfully.");
    } catch (error) {
      toast.error(error.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyCredentials = () => {
    const credentials = `Name: ${successInfo.name}
Login Email: ${successInfo.loginEmail}
Temporary Password: ${successInfo.temporaryPassword}`;

    navigator.clipboard.writeText(credentials);
    toast.success("Login information copied.");
  };

  if (successInfo) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border border-emerald-100 bg-white p-8 text-center shadow-[0_1px_2px_rgba(17,24,39,0.04),0_24px_50px_-40px_rgba(55,48,163,0.4)]">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 ring-1 ring-inset ring-emerald-100">
            <CheckCircle2 className="h-9 w-9 text-emerald-600" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[#111827]">
            Coordinator Created Successfully!
          </h1>

          <p className="mt-2 text-sm text-[#6B7280]">
            The Activity Coordinator account is ready.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E5F6] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_24px_50px_-40px_rgba(55,48,163,0.4)]">
          <h2 className="mb-5 text-[17px] font-semibold tracking-tight text-[#111827]">
            Coordinator Login Information
          </h2>

          <div className="space-y-4">
            <div>
              <p className="text-xs text-gray-500">Full Name</p>
              <p className="mt-1 font-semibold text-gray-900">
                {successInfo.name}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Login Email</p>
              <p className="mt-1 break-all font-semibold text-gray-900">
                {successInfo.loginEmail}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">
                Temporary Password
              </p>
              <p className="mt-1 font-semibold text-gray-900">
                {successInfo.temporaryPassword}
              </p>
            </div>
          </div>

          <button
            onClick={copyCredentials}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <Copy size={17} />
            Copy Login Information
          </button>

          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            Please securely share these login credentials with
            the coordinator.
          </p>
        </div>

        <button
          onClick={() => setSuccessInfo(null)}
          className="w-full rounded-xl bg-[#3730A3] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(55,48,163,0.65)] transition hover:bg-[#2E2A8B]"
        >
          Register Another Coordinator
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#6B7280] transition hover:text-[#3730A3]"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>

        <PageHeader
          eyebrow="People"
          title="Add Activity Coordinator"
          subtitle="Create an account for managing school activities."
          icon={UserPlus}
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-[#E8E5F6] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04),0_24px_50px_-40px_rgba(55,48,163,0.4)] sm:p-7"
      >
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            <User className="mr-1.5 inline h-4 w-4 text-gray-400" />
            Full Name <span className="text-red-500">*</span>
          </label>

          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Enter coordinator full name"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            required
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            <LockKeyhole className="mr-1.5 inline h-4 w-4 text-gray-400" />
            Temporary Password <span className="text-red-500">*</span>
          </label>

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="temporaryPassword"
              value={form.temporaryPassword}
              onChange={handleChange}
              placeholder="Enter at least 8 characters"
              minLength={8}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-12 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              aria-label="Toggle password visibility"
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          <p className="mt-2 text-xs text-gray-500">
            Password must contain at least 8 characters.
          </p>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
          <p className="text-sm font-semibold text-[#2E2A8B]">
            Account Information
          </p>
          <p className="mt-1 text-sm leading-relaxed text-indigo-700/80">
            Login Email will be generated automatically.
            The account role will be ACTIVITY_COORDINATOR.
          </p>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(55,48,163,0.65)] transition hover:bg-[#2E2A8B] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Creating Account...
            </>
          ) : (
            <>
              <UserPlus size={18} />
              Create Coordinator Account
            </>
          )}
        </button>
      </form>
    </div>
  );
}
