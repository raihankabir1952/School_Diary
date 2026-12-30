"use client";

import { useEffect, useState } from "react";
import {
    AlertCircle,
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Link2,
    Loader2,
    Plus,
    Search,
    Unlink,
    UserPlus,
    Users,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, PageHeader, SectionCard } from "@/components/dashboard/widgets";
import AdminAvatar from "@/components/dashboard/AdminAvatar";
import {
    fetchAdminUserImageLookup,
    findAdminUserImage,
} from "@/components/dashboard/admin-user-images";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
const inputClassName =
    "w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#3730A3] focus:ring-2 focus:ring-indigo-100";

export default function ParentStudentsPage() {
    // Parent accounts list
    const [parents, setParents] = useState([]);
    const [userImageLookup, setUserImageLookup] = useState(null);
    const [parentPagination, setParentPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });
    const [parentSearchInput, setParentSearchInput] = useState("");
    const [parentSearch, setParentSearch] = useState("");
    const [parentPage, setParentPage] = useState(1);
    const [parentsLoading, setParentsLoading] = useState(true);
    const [parentsError, setParentsError] = useState(null);

    // Selected parent + linked students
    const [selectedParent, setSelectedParent] = useState(null);
    const [linkedStudents, setLinkedStudents] = useState([]);
    const [linksLoading, setLinksLoading] = useState(false);
    const [linksError, setLinksError] = useState(null);

    // Available students (search to link)
    const [studentSearchInput, setStudentSearchInput] = useState("");
    const [studentSearch, setStudentSearch] = useState("");
    const [availableStudents, setAvailableStudents] = useState([]);
    const [studentsLoading, setStudentsLoading] = useState(false);
    const [studentsError, setStudentsError] = useState(null);

    // Link / unlink actions
    const [linkingId, setLinkingId] = useState(null);
    const [unlinkTarget, setUnlinkTarget] = useState(null);
    const [removing, setRemoving] = useState(false);

    // Create parent account form
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [createForm, setCreateForm] = useState({
        name: "",
        temporaryPassword: "",
    });
    const [creating, setCreating] = useState(false);
    const [createdAccount, setCreatedAccount] = useState(null);

    // Resolve profile photos uploaded from Student profile pages (stored on the
    // Better Auth user record) as a fallback for linked/searched students.
    useEffect(() => {
        let cancelled = false;

        const loadUserImages = async () => {
            const lookup = await fetchAdminUserImageLookup();
            if (!cancelled) setUserImageLookup(lookup);
        };

        loadUserImages();

        return () => {
            cancelled = true;
        };
    }, []);

    // Fetch parent accounts (server-side search + pagination)
    useEffect(() => {
        let cancelled = false;

        const fetchParents = async () => {
            try {
                setParentsLoading(true);
                setParentsError(null);

                const params = new URLSearchParams({
                    page: String(parentPage),
                    limit: "10",
                });

                if (parentSearch.trim()) params.set("search", parentSearch.trim());

                const response = await fetch(`${API_URL}/api/parents?${params}`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Failed to fetch parent accounts.");
                }

                if (cancelled) return;

                setParents(result.data?.parents || []);
                setParentPagination(
                    result.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 }
                );
            } catch (err) {
                if (cancelled) return;
                setParentsError(err.message);
                setParents([]);
                toast.error(err.message);
            } finally {
                if (!cancelled) setParentsLoading(false);
            }
        };

        fetchParents();

        return () => {
            cancelled = true;
        };
    }, [parentSearch, parentPage]);

    // Fetch linked students for the selected parent
    const fetchRelationships = async (parentUserId) => {
        try {
            setLinksLoading(true);
            setLinksError(null);

            const response = await fetch(
                `${API_URL}/api/parents/admin/${parentUserId}/children`,
                { credentials: "include" }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to fetch linked students.");
            }

            setLinkedStudents(result.data?.linkedStudents || []);
        } catch (err) {
            setLinksError(err.message);
            setLinkedStudents([]);
            toast.error(err.message);
        } finally {
            setLinksLoading(false);
        }
    };

    // Select a parent
    const handleSelectParent = (parent) => {
        setSelectedParent(parent);
        setStudentSearchInput("");
        setStudentSearch("");
        setAvailableStudents([]);
        setStudentsError(null);
        fetchRelationships(parent.parentUserId);
    };

    // Clear selection
    const handleClearParent = () => {
        setSelectedParent(null);
        setLinkedStudents([]);
        setLinksError(null);
        setStudentSearchInput("");
        setStudentSearch("");
        setAvailableStudents([]);
        setStudentsError(null);
    };

    // Search available students (admin students API, reused)
    // Fetch available students only when a search term is applied.
    // Empty searches are handled in the input's change handler instead of
    // clearing state from inside the effect.
    useEffect(() => {
        if (!studentSearch.trim()) return;

        let cancelled = false;

        const fetchStudents = async () => {
            try {
                setStudentsLoading(true);
                setStudentsError(null);

                const params = new URLSearchParams({
                    search: studentSearch.trim(),
                    page: "1",
                    limit: "10",
                });

                const response = await fetch(`${API_URL}/api/students?${params}`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Failed to fetch students.");
                }

                if (cancelled) return;

                setAvailableStudents(result.data?.students || []);
            } catch (err) {
                if (cancelled) return;
                setStudentsError(err.message);
                setAvailableStudents([]);
            } finally {
                if (!cancelled) setStudentsLoading(false);
            }
        };

        const timer = setTimeout(fetchStudents, 400);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [studentSearch]);

    const handleStudentSearch = (event) => {
        event.preventDefault();
        setStudentSearch(studentSearchInput);
    };

    // Link a student to the selected parent
    const handleLink = async (student) => {
        if (!selectedParent) return;

        // Prevent duplicate linking (client-side guard; server also enforces it)
        if (linkedStudents.some((item) => item.studentId === student.studentId)) {
            toast.error("This student is already linked.");
            return;
        }

        try {
            setLinkingId(student.studentId);

            const response = await fetch(`${API_URL}/api/parents/admin/links`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    parentUserId: selectedParent.parentUserId,
                    studentId: student.studentId,
                }),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to link student.");
            }

            setLinkedStudents(result.data?.linkedStudents || []);
            toast.success(`${student.name} linked successfully.`);
            setStudentSearchInput("");
            setStudentSearch("");
            setAvailableStudents([]);
        } catch (err) {
            toast.error(err.message || "Something went wrong.");
        } finally {
            setLinkingId(null);
        }
    };

    // Unlink a student (with confirmation)
    const handleUnlink = async () => {
        if (!selectedParent || !unlinkTarget) return;

        try {
            setRemoving(true);

            const response = await fetch(
                `${API_URL}/api/parents/admin/links/${selectedParent.parentUserId}/${unlinkTarget.studentId}`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to unlink student.");
            }

            setLinkedStudents(result.data?.linkedStudents || []);
            toast.success(`${unlinkTarget.name} unlinked successfully.`);
            setUnlinkTarget(null);
        } catch (err) {
            toast.error(err.message || "Something went wrong.");
        } finally {
            setRemoving(false);
        }
    };

    // Create a Parent account
    const handleCreateParent = async (event) => {
        event.preventDefault();

        if (!createForm.name.trim()) {
            toast.error("Parent name is required.");
            return;
        }

        if (createForm.temporaryPassword.length < 8) {
            toast.error("Password must be at least 8 characters.");
            return;
        }

        try {
            setCreating(true);

            const response = await fetch(`${API_URL}/api/parents/admin/accounts`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: createForm.name.trim(),
                    temporaryPassword: createForm.temporaryPassword,
                }),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to create parent account.");
            }

            setCreatedAccount({
                name: result.data.name,
                loginEmail: result.data.loginEmail,
                temporaryPassword: createForm.temporaryPassword,
            });

            setCreateForm({ name: "", temporaryPassword: "" });
            toast.success("Parent account created successfully.");

            // Refresh the parent list (new accounts start unlinked)
            setParentPage(1);
            setParentSearch("");
            setParentSearchInput("");
        } catch (err) {
            toast.error(err.message || "Something went wrong.");
        } finally {
            setCreating(false);
        }
    };

    // Students already linked (used to prevent duplicate linking in UI)
    const linkedIds = new Set(linkedStudents.map((item) => item.studentId));

    const rangeStart =
        parentPagination.total === 0 ? 0 : (parentPage - 1) * parentPagination.limit + 1;
    const rangeEnd = Math.min(
        parentPage * parentPagination.limit,
        parentPagination.total
    );

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <PageHeader
                eyebrow="People"
                title="Parent – Student Links"
                subtitle="Link student records to parent accounts. Only administrators can manage these relationships."
                icon={Link2}
                actions={
                    <button
                        type="button"
                        onClick={() => setShowCreateForm((value) => !value)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(55,48,163,0.65)] transition hover:bg-[#2E2A8B] sm:w-auto"
                    >
                        <UserPlus className="h-4 w-4" />
                        {showCreateForm ? "Close" : "Create Parent Account"}
                    </button>
                }
            />

            {/* Create Parent Account */}
            {showCreateForm && (
                <SectionCard
                    title="Create Parent Account"
                    subtitle="Register a login account with the PARENT role."
                >
                    {createdAccount ? (
                        <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <p className="text-sm font-semibold text-green-800">
                                        Parent account created
                                    </p>
                                    <p className="mt-2 text-sm text-green-900">
                                        Name: <span className="font-semibold">{createdAccount.name}</span>
                                    </p>
                                    <p className="text-sm text-green-900">
                                        Login Email:{" "}
                                        <span className="break-all font-semibold">
                                            {createdAccount.loginEmail}
                                        </span>
                                    </p>
                                    <p className="text-sm text-green-900">
                                        Temporary Password:{" "}
                                        <span className="font-semibold">
                                            {createdAccount.temporaryPassword}
                                        </span>
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setCreatedAccount(null)}
                                    className="rounded-lg p-1 text-green-700 hover:bg-green-100"
                                    aria-label="Dismiss"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <p className="mt-3 text-xs text-green-800">
                                Please securely share these login credentials with the parent.
                            </p>
                        </div>
                    ) : (
                        <form
                            onSubmit={handleCreateParent}
                            className="grid gap-4 md:grid-cols-2"
                        >
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Full Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.name}
                                    onChange={(e) =>
                                        setCreateForm((prev) => ({ ...prev, name: e.target.value }))
                                    }
                                    placeholder="Enter parent full name"
                                    className={inputClassName}
                                    required
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    Temporary Password <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    value={createForm.temporaryPassword}
                                    onChange={(e) =>
                                        setCreateForm((prev) => ({
                                            ...prev,
                                            temporaryPassword: e.target.value,
                                        }))
                                    }
                                    placeholder="Enter at least 8 characters"
                                    minLength={8}
                                    className={inputClassName}
                                    required
                                />
                            </div>
                            <div className="md:col-span-2">
                                <button
                                    type="submit"
                                    disabled={creating}
                                    className="flex items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {creating ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Creating Account...
                                        </>
                                    ) : (
                                        <>
                                            <UserPlus className="h-4 w-4" />
                                            Create Parent Account
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </SectionCard>
            )}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                {/* Parents list */}
                <SectionCard
                    title="Parent Accounts"
                    subtitle={
                        parentsLoading
                            ? "Loading parents..."
                            : `${parentPagination.total} parent${parentPagination.total === 1 ? "" : "s"} found`
                    }
                    className="xl:col-span-1"
                >
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            setParentSearch(parentSearchInput);
                            setParentPage(1);
                        }}
                        className="relative mb-4"
                    >
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={parentSearchInput}
                            onChange={(e) => setParentSearchInput(e.target.value)}
                            placeholder="Search by name or email"
                            className={`${inputClassName} pl-11`}
                        />
                    </form>

                    {parentsLoading ? (
                        <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                            <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                            Loading parents...
                        </div>
                    ) : parentsError ? (
                        <div className="flex flex-col items-center px-4 py-10 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                                <AlertCircle size={22} />
                            </div>
                            <h4 className="mt-4 text-sm font-semibold text-gray-800">
                                Failed to load parents
                            </h4>
                            <p className="mt-1 max-w-md text-sm text-gray-500">{parentsError}</p>
                        </div>
                    ) : parents.length === 0 ? (
                        <div className="flex flex-col items-center px-4 py-10 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                                <Users size={22} />
                            </div>
                            <h4 className="mt-4 text-sm font-semibold text-gray-800">
                                No parent accounts found
                            </h4>
                            <p className="mt-1 max-w-md text-sm text-gray-500">
                                {parentSearch
                                    ? "No parents match the current search."
                                    : "Create a parent account first, then link students to it."}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-3">
                                {parents.map((parent) => {
                                    const isSelected =
                                        selectedParent?.parentUserId === parent.parentUserId;

                                    return (
                                        <button
                                            key={parent.parentUserId}
                                            type="button"
                                            onClick={() => handleSelectParent(parent)}
                                            aria-pressed={isSelected}
                                            className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                                                isSelected
                                                    ? "border-[#3730A3] bg-indigo-50 ring-1 ring-[#3730A3]"
                                                    : "border-indigo-100 bg-white hover:bg-indigo-50"
                                            }`}
                                        >
                                            <AdminAvatar
                                                src={parent.image}
                                                name={parent.name}
                                                alt={parent.name || "Parent"}
                                                size="sm"
                                                tone={isSelected ? "indigoSolid" : "indigo"}
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-semibold text-[#1F2937]">
                                                    {parent.name || "Unnamed parent"}
                                                </span>
                                                <span className="block truncate text-xs text-gray-500">
                                                    {parent.email}
                                                </span>
                                            </span>
                                            <Badge
                                                className={
                                                    isSelected
                                                        ? "bg-[#3730A3] text-white"
                                                        : "bg-indigo-50 text-[#3730A3]"
                                                }
                                            >
                                                {parent.childrenCount} linked
                                            </Badge>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Parent pagination */}
                            <div className="mt-5 flex items-center justify-between">
                                <p className="text-xs text-gray-500">
                                    {rangeStart}–{rangeEnd} of {parentPagination.total}
                                </p>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setParentPage((p) => Math.max(1, p - 1))}
                                        disabled={parentPage <= 1}
                                        aria-label="Previous page"
                                        className="rounded-lg border border-gray-300 p-1.5 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <span className="text-xs text-gray-600">
                                        {parentPagination.page} / {parentPagination.totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setParentPage((p) =>
                                                Math.min(parentPagination.totalPages, p + 1)
                                            )
                                        }
                                        disabled={parentPage >= parentPagination.totalPages}
                                        aria-label="Next page"
                                        className="rounded-lg border border-gray-300 p-1.5 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </SectionCard>

                {/* Relationship management */}
                <div className="space-y-6 xl:col-span-2">
                    {!selectedParent ? (
                        <SectionCard
                            title="Linked Students"
                            subtitle="Select a parent account to view and manage linked students."
                        >
                            <div className="flex flex-col items-center px-4 py-12 text-center">
                                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                                    <Link2 size={26} />
                                </div>
                                <h4 className="mt-4 text-sm font-semibold text-gray-800">
                                    No parent selected
                                </h4>
                                <p className="mt-1 max-w-md text-sm text-gray-500">
                                    Choose a parent from the list to see their linked students and
                                    add new ones.
                                </p>
                            </div>
                        </SectionCard>
                    ) : (
                        <>
                            {/* Selected parent */}
                            <div className="rounded-2xl border border-[#3730A3] bg-white p-5 shadow-sm">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <AdminAvatar
                                            src={selectedParent.image}
                                            name={selectedParent.name}
                                            alt={selectedParent.name || "Parent"}
                                            size="md"
                                            tone="indigoSolid"
                                        />
                                        <div>
                                            <h3 className="text-lg font-bold text-[#1F2937]">
                                                {selectedParent.name || "Unnamed parent"}
                                            </h3>
                                            <p className="text-sm text-gray-500">
                                                {selectedParent.email}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleClearParent}
                                        className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
                                    >
                                        <ArrowLeft size={16} />
                                        Change Parent
                                    </button>
                                </div>
                            </div>

                            {/* Linked students */}
                            <SectionCard
                                title="Linked Students"
                                subtitle={
                                    linksLoading
                                        ? "Loading linked students..."
                                        : `${linkedStudents.length} student${linkedStudents.length === 1 ? "" : "s"} linked to this parent`
                                }
                            >
                                {linksLoading ? (
                                    <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                                        <Loader2 className="h-6 w-6 animate-spin text-[#3730A3]" />
                                        Loading linked students...
                                    </div>
                                ) : linksError ? (
                                    <div className="flex flex-col items-center px-4 py-10 text-center">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                                            <AlertCircle size={22} />
                                        </div>
                                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                                            Failed to load linked students
                                        </h4>
                                        <p className="mt-1 max-w-md text-sm text-gray-500">
                                            {linksError}
                                        </p>
                                    </div>
                                ) : linkedStudents.length === 0 ? (
                                    <div className="flex flex-col items-center px-4 py-10 text-center">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-[#3730A3]">
                                            <Users size={22} />
                                        </div>
                                        <h4 className="mt-4 text-sm font-semibold text-gray-800">
                                            No students linked yet
                                        </h4>
                                        <p className="mt-1 max-w-md text-sm text-gray-500">
                                            Search for a student below and link them to this parent.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[640px] text-left">
                                            <thead>
                                                <tr className="border-b border-indigo-50 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                    <th className="pb-3 pr-4 font-semibold">Student</th>
                                                    <th className="pb-3 pr-4 font-semibold">Student ID</th>
                                                    <th className="pb-3 pr-4 font-semibold">Class</th>
                                                    <th className="pb-3 pr-4 font-semibold">Roll</th>
                                                    <th className="pb-3 font-semibold">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {linkedStudents.map((student) => (
                                                    <tr
                                                        key={student.studentId}
                                                        className="border-b border-indigo-50 last:border-b-0"
                                                    >
                                                        <td className="py-3 pr-4">
                                                            <div className="flex items-center gap-3">
                                                                <AdminAvatar
                                                                    src={
                                                                        student.image ||
                                                                        findAdminUserImage(userImageLookup, {
                                                                            name: student.name,
                                                                            roles: ["STUDENT"],
                                                                        })
                                                                    }
                                                                    name={student.name}
                                                                    alt={student.name || "Student"}
                                                                    size="sm"
                                                                    tone="indigo"
                                                                />
                                                                <div>
                                                                    <p className="font-medium text-gray-800">
                                                                        {student.name || "Not provided"}
                                                                    </p>
                                                                    <p className="text-xs text-gray-500">
                                                                        {student.sectionName
                                                                            ? `Section ${student.sectionName}`
                                                                            : "—"}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                            {student.studentId}
                                                        </td>
                                                        <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                            {student.className || "—"}
                                                        </td>
                                                        <td className="whitespace-nowrap py-3 pr-4 text-sm text-gray-600">
                                                            {student.rollNumber || "—"}
                                                        </td>
                                                        <td className="whitespace-nowrap py-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => setUnlinkTarget(student)}
                                                                title="Unlink Student"
                                                                className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                                                            >
                                                                <Unlink size={14} />
                                                                Unlink
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </SectionCard>

                            {/* Link a student */}
                            <SectionCard
                                title="Link a Student"
                                subtitle="Search for a student and link them to the selected parent."
                            >
                                <form onSubmit={handleStudentSearch} className="flex gap-3">
                                    <div className="relative flex-1">
                                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                        <input
                                            type="text"
                                            value={studentSearchInput}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                setStudentSearchInput(value);
                                                if (!value.trim()) setStudentSearch("");
                                            }}
                                            placeholder="Search by name or student ID"
                                            className={`${inputClassName} pl-11`}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        className="flex shrink-0 items-center gap-2 rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-800"
                                    >
                                        <Search size={16} />
                                        Search
                                    </button>
                                </form>

                                <div className="mt-4">
                                    {studentsLoading ? (
                                        <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
                                            <Loader2 className="h-5 w-5 animate-spin text-[#3730A3]" />
                                            Searching students...
                                        </div>
                                    ) : studentsError ? (
                                        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                                            {studentsError}
                                        </div>
                                    ) : !studentSearch.trim() ? (
                                        <p className="py-6 text-center text-sm text-gray-400">
                                            Enter a student name or ID to search.
                                        </p>
                                    ) : availableStudents.length === 0 ? (
                                        <p className="py-6 text-center text-sm text-gray-500">
                                            No students match your search.
                                        </p>
                                    ) : (
                                        <ul className="space-y-3">
                                            {availableStudents.map((student) => {
                                                const isLinked = linkedIds.has(student.studentId);
                                                const isLinking = linkingId === student.studentId;

                                                return (
                                                    <li
                                                        key={student.studentId}
                                                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3"
                                                    >
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <AdminAvatar
                                                                src={
                                                                    student.image ||
                                                                    findAdminUserImage(userImageLookup, {
                                                                        name: student.name,
                                                                        roles: ["STUDENT"],
                                                                    })
                                                                }
                                                                name={student.name}
                                                                alt={student.name || "Student"}
                                                                size="xs"
                                                                tone="indigo"
                                                            />
                                                            <div className="min-w-0">
                                                                <p className="truncate text-sm font-semibold text-gray-800">
                                                                    {student.name}
                                                                </p>
                                                                <p className="text-xs text-gray-500">
                                                                    {student.studentId} · Class{" "}
                                                                    {student.className || "—"} · Roll{" "}
                                                                    {student.rollNumber || "—"}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        {isLinked ? (
                                                            <Badge className="bg-emerald-100 text-emerald-700">
                                                                Already linked
                                                            </Badge>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleLink(student)}
                                                                disabled={isLinking}
                                                                className="flex items-center gap-1.5 rounded-lg bg-[#3730A3] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                                                            >
                                                                {isLinking ? (
                                                                    <>
                                                                        <Loader2 size={14} className="animate-spin" />
                                                                        Linking...
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Plus size={14} />
                                                                        Link Student
                                                                    </>
                                                                )}
                                                            </button>
                                                        )}
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </div>
                            </SectionCard>
                        </>
                    )}
                </div>
            </div>

            {/* Unlink confirmation modal */}
            {unlinkTarget && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    onClick={() => !removing && setUnlinkTarget(null)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-red-100 p-3 text-red-600">
                                <AlertCircle size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">
                                    Unlink Student
                                </h2>
                                <p className="text-sm text-gray-500">
                                    {unlinkTarget.name} ({unlinkTarget.studentId})
                                </p>
                            </div>
                        </div>

                        <p className="mt-4 text-sm leading-6 text-gray-600">
                            This removes the relationship only. The student and parent
                            accounts stay untouched and no data is deleted.
                        </p>

                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
                            <button
                                type="button"
                                onClick={() => setUnlinkTarget(null)}
                                disabled={removing}
                                className="flex-1 rounded-xl border border-gray-300 px-4 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleUnlink}
                                disabled={removing}
                                className="flex-1 rounded-xl bg-red-600 px-4 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                            >
                                {removing ? "Unlinking..." : "Confirm Unlink"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
