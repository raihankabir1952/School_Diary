"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Baby,
  GraduationCap,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Badge, SectionCard } from "@/components/dashboard/widgets";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?";

export default function MyChildrenPage() {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Loading is triggered from event handlers; the effect reacts to it, so
  // no state updates run synchronously while the effect executes.
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadChildren = async () => {
      try {
        const response = await fetch(`${API_URL}/api/parents/children`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to fetch your children.");
        }

        if (cancelled) return;

        setChildren(result.data || []);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(err.message || "Something went wrong.");
        setChildren([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadChildren();

    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const refresh = () => {
    setLoading(true);
    setRefreshTick((tick) => tick + 1);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            My Children
          </h2>
          <p className="mt-2 text-sm text-gray-500 sm:text-base">
            Students linked to your account by the school administrator.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 py-2.5 text-sm font-medium text-[#3730A3] transition hover:bg-indigo-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <SectionCard
        title="Linked Children"
        subtitle={
          loading
            ? "Loading your children..."
            : `${children.length} ${children.length === 1 ? "child" : "children"} linked to your account`
        }
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
            Loading your children...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertCircle size={22} />
            </div>
            <h4 className="mt-4 text-sm font-semibold text-gray-800">
              Failed to load your children
            </h4>
            <p className="mt-1 max-w-md text-sm text-gray-500">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        ) : children.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
              <Baby size={26} />
            </div>
            <h4 className="mt-4 text-base font-semibold text-gray-800">
              No children linked yet
            </h4>
            <p className="mt-1 max-w-md text-sm text-gray-500">
              Your account does not have any linked students yet. Once the school
              administrator links your children to your account, they will appear
              here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {children.map((child) => (
              <div
                key={child.studentId}
                className="rounded-2xl border border-indigo-50 bg-[#F8F7FF] p-5 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  {child.image ? (
                    <img
                      src={child.image}
                      alt={child.name}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-[#3730A3]">
                      {getInitials(child.name)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-bold text-[#1F2937]">
                      {child.name}
                    </h4>
                    <p className="text-xs text-gray-500">{child.studentId}</p>
                  </div>
                  <span className="ml-auto">
                    <Badge
                      className={
                        child.accountStatus === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }
                    >
                      {child.accountStatus || "Not provided"}
                    </Badge>
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-indigo-50 bg-white px-3 py-2">
                    <p className="text-xs text-gray-500">Class</p>
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {child.className || "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-indigo-50 bg-white px-3 py-2">
                    <p className="text-xs text-gray-500">Section</p>
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {child.sectionName || "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-indigo-50 bg-white px-3 py-2">
                    <p className="text-xs text-gray-500">Roll Number</p>
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {child.rollNumber || "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-indigo-50 bg-white px-3 py-2">
                    <p className="text-xs text-gray-500">Academic Year</p>
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {child.academicYear || "Not provided"}
                    </p>
                  </div>
                </div>

                <Link
                  href="/parent-dashboard"
                  className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
                >
                  <GraduationCap size={16} />
                  View Overview
                </Link>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
