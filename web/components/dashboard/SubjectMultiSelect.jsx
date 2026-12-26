"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, X } from "lucide-react";

/**
 * Multi-select subject dropdown used by the Admin Teacher Create/Edit forms.
 *
 * Controlled component: the parent owns the selected subject IDs and passes
 * the available options (`[{ subjectId, subjectName }]`) loaded from the
 * Subjects API. Selected subjects are shown as removable chips below the
 * trigger so the current selection is always visible.
 *
 * Loading / error / empty states are rendered inside the control.
 */
export default function SubjectMultiSelect({
    options = [],
    value = [],
    onChange,
    loading = false,
    error = null,
    placeholder = "Select subjects",
    emptyMessage = "No subjects available.",
    className = "",
}) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    // Close the panel when clicking outside of it.
    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handlePointerDown);

        return () => document.removeEventListener("mousedown", handlePointerDown);
    }, [open]);

    const selectedIds = Array.isArray(value) ? value : [];
    const optionById = new Map(
        options.map((option) => [option.subjectId, option])
    );

    const toggleSubject = (subjectId) => {
        const next = selectedIds.includes(subjectId)
            ? selectedIds.filter((id) => id !== subjectId)
            : [...selectedIds, subjectId];

        onChange?.(next);
    };

    const removeSubject = (subjectId) => {
        onChange?.(selectedIds.filter((id) => id !== subjectId));
    };

    return (
        <div className="w-full">
            <div ref={containerRef} className="relative">
                <button
                    type="button"
                    onClick={() => setOpen((previous) => !previous)}
                    disabled={loading}
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    className={`${className} flex w-full items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${
                        selectedIds.length === 0
                            ? "text-gray-500"
                            : "text-gray-700"
                    }`}
                >
                    <span className="truncate">
                        {loading
                            ? "Loading subjects..."
                            : selectedIds.length === 0
                              ? placeholder
                              : `${selectedIds.length} subject${
                                    selectedIds.length === 1 ? "" : "s"
                                } selected`}
                    </span>

                    {loading ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#3730A3]" />
                    ) : (
                        <ChevronDown
                            className={`h-4 w-4 shrink-0 text-gray-400 transition ${
                                open ? "rotate-180" : ""
                            }`}
                        />
                    )}
                </button>

                {open && (
                    <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
                        {options.length === 0 ? (
                            <p className="px-3 py-3 text-sm text-gray-500">
                                {emptyMessage}
                            </p>
                        ) : (
                            <>
                                <div className="max-h-56 overflow-y-auto py-1">
                                    {options.map((option) => {
                                        const selected = selectedIds.includes(
                                            option.subjectId
                                        );

                                        return (
                                            <button
                                                key={option.subjectId}
                                                type="button"
                                                onClick={() =>
                                                    toggleSubject(
                                                        option.subjectId
                                                    )
                                                }
                                                className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition ${
                                                    selected
                                                        ? "bg-indigo-50 text-[#3730A3]"
                                                        : "text-gray-700 hover:bg-indigo-50"
                                                }`}
                                            >
                                                <span
                                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                                        selected
                                                            ? "border-[#3730A3] bg-[#3730A3]"
                                                            : "border-gray-300 bg-white"
                                                    }`}
                                                >
                                                    {selected && (
                                                        <Check className="h-3 w-3 text-white" />
                                                    )}
                                                </span>
                                                <span className="truncate">
                                                    {option.subjectName}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="flex items-center justify-between border-t border-gray-100 px-3 py-2">
                                    <span className="text-xs text-gray-400">
                                        {selectedIds.length} selected
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => onChange?.([])}
                                        disabled={selectedIds.length === 0}
                                        className="text-xs font-semibold text-[#3730A3] transition hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Clear all
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>

            {error && (
                <p className="mt-1.5 text-xs text-red-600">{error}</p>
            )}

            {selectedIds.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                    {selectedIds.map((subjectId) => (
                        <span
                            key={subjectId}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-[#3730A3]"
                        >
                            {optionById.get(subjectId)?.subjectName || subjectId}
                            <button
                                type="button"
                                onClick={() => removeSubject(subjectId)}
                                aria-label={`Remove ${
                                    optionById.get(subjectId)?.subjectName ||
                                    subjectId
                                }`}
                                className="rounded-full p-0.5 text-indigo-400 transition hover:bg-indigo-100 hover:text-[#3730A3]"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}
