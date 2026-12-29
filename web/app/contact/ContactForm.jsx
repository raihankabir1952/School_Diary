"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
    AlertCircle,
    CheckCircle2,
    Info,
    Loader2,
    Send,
} from "lucide-react";
import { toast } from "sonner";

const FIELD_ORDER = ["name", "email", "subject", "message"];

const FIELD_IDS = {
    name: "contact-name",
    email: "contact-email",
    subject: "contact-subject",
    message: "contact-message",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const initialValues = {
    name: "",
    email: "",
    subject: "",
    message: "",
};

const validateField = (name, rawValue) => {
    const value = String(rawValue ?? "").trim();

    switch (name) {
        case "name":
            if (!value) return "Full name is required.";
            if (value.length < 2) {
                return "Please enter at least 2 characters for your name.";
            }
            if (value.length > 80) {
                return "Name must be 80 characters or fewer.";
            }
            return "";

        case "email":
            if (!value) return "Email address is required.";
            if (value.length > 254 || !EMAIL_PATTERN.test(value)) {
                return "Please enter a valid email address.";
            }
            return "";

        case "subject":
            if (!value) return "Subject is required.";
            if (value.length < 3) {
                return "Please enter at least 3 characters for the subject.";
            }
            if (value.length > 120) {
                return "Subject must be 120 characters or fewer.";
            }
            return "";

        case "message":
            if (!value) return "Message is required.";
            if (value.length < 10) {
                return "Please enter at least 10 characters for your message.";
            }
            if (value.length > 2000) {
                return "Message must be 2000 characters or fewer.";
            }
            return "";

        default:
            return "";
    }
};

const validateForm = (values) => {
    const nextErrors = {};

    FIELD_ORDER.forEach((field) => {
        const error = validateField(field, values[field]);

        if (error) {
            nextErrors[field] = error;
        }
    });

    return nextErrors;
};

const buildMailtoUrl = (contactEmail, { name, email, subject, message }) => {
    const body = [
        `Name: ${name.trim()}`,
        `Email: ${email.trim()}`,
        "",
        message.trim(),
    ].join("\n");

    return `mailto:${contactEmail}?subject=${encodeURIComponent(
        subject.trim()
    )}&body=${encodeURIComponent(body)}`;
};

const inputClassName = (hasError) =>
    `w-full rounded-xl border px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        hasError
            ? "border-red-300 bg-red-50/40 focus:border-red-400 focus:bg-white focus:ring-red-100"
            : "border-indigo-100 bg-[#F8F7FF]/60 focus:border-[#3730A3] focus:bg-white focus:ring-indigo-100"
    }`;

const labelClassName = "mb-2 block text-sm font-medium text-gray-700";

const FieldError = ({ id, message }) =>
    message ? (
        <p
            id={id}
            role="alert"
            className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-red-600"
        >
            <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
            />
            {message}
        </p>
    ) : null;

export default function ContactForm({ contactEmail }) {
    const reduceMotion = useReducedMotion();

    const [values, setValues] = useState(initialValues);
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [draftStatus, setDraftStatus] = useState(null);
    const [draftUrl, setDraftUrl] = useState("");

    const handleChange = (event) => {
        const { name, value } = event.target;

        setValues((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => {
            if (!previous[name]) return previous;

            const next = { ...previous };
            delete next[name];
            return next;
        });

        if (draftStatus) {
            setDraftStatus(null);
            setDraftUrl("");
        }
    };

    const handleBlur = (event) => {
        const { name, value } = event.target;
        const error = validateField(name, value);

        setErrors((previous) => {
            if (error) {
                return { ...previous, [name]: error };
            }

            if (!previous[name]) return previous;

            const next = { ...previous };
            delete next[name];
            return next;
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (isSubmitting) return;

        const nextErrors = validateForm(values);
        const firstInvalidField = FIELD_ORDER.find(
            (field) => nextErrors[field]
        );

        if (firstInvalidField) {
            setErrors(nextErrors);
            setDraftStatus(null);
            setDraftUrl("");

            document.getElementById(FIELD_IDS[firstInvalidField])?.focus();

            toast.error(
                "Please check the highlighted fields before preparing your email draft."
            );
            return;
        }

        setErrors({});
        setDraftStatus(null);
        setDraftUrl("");
        setIsSubmitting(true);

        try {
            const mailtoUrl = buildMailtoUrl(contactEmail, values);

            // Allow the loading state to paint before handing off to the
            // visitor's default email app. No network request is made.
            await new Promise((resolve) => {
                window.setTimeout(resolve, 450);
            });

            const mailLink = document.createElement("a");
            mailLink.href = mailtoUrl;
            mailLink.style.display = "none";
            document.body.appendChild(mailLink);
            mailLink.click();
            mailLink.remove();

            setDraftUrl(mailtoUrl);
            setDraftStatus({
                type: "success",
                title: "Email draft prepared",
                message: `Your email app should open with the message filled in. Nothing has been sent from this page — review the draft and send it yourself. If no email app opened, write to ${contactEmail} directly.`,
            });

            toast.success("Email draft prepared — nothing sent yet", {
                description:
                    "Review and send the message from your email app.",
            });
        } catch {
            setDraftStatus({
                type: "error",
                title: "Could not prepare the email draft",
                message: `Please write to ${contactEmail} directly from your email app.`,
            });

            toast.error(
                `Could not prepare the email draft. Please email ${contactEmail} directly.`
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <motion.section
            aria-labelledby="contact-form-heading"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: reduceMotion ? 0 : 0.5,
                ease: "easeOut",
            }}
            className="rounded-3xl border border-indigo-100/80 bg-white p-6 shadow-xl shadow-indigo-100/40 sm:p-8"
        >
            <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                    <Send className="h-5 w-5" aria-hidden="true" />
                </span>

                <div>
                    <h2
                        id="contact-form-heading"
                        className="text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl"
                    >
                        Write a message
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-gray-500">
                        Complete the fields below to prepare an email draft.
                    </p>
                </div>
            </div>

            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                    <Info className="h-4 w-4" aria-hidden="true" />
                </span>

                <div className="min-w-0">
                    <p className="text-sm font-semibold text-amber-900">
                        Online message delivery is not available yet
                    </p>
                    <p className="mt-1 text-sm leading-6 text-amber-800">
                        This form does not send messages to a server. After
                        validation, it opens a pre-filled email draft in your
                        email app addressed to{" "}
                        <a
                            href={`mailto:${contactEmail}`}
                            className="font-semibold underline underline-offset-2 transition hover:text-amber-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                        >
                            {contactEmail}
                        </a>
                        . Nothing is sent until you send it yourself from your
                        email app.
                    </p>
                </div>
            </div>

            <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-6 space-y-5"
            >
                <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor={FIELD_IDS.name}
                            className={labelClassName}
                        >
                            Full Name{" "}
                            <span className="text-red-500" aria-hidden="true">
                                *
                            </span>
                        </label>

                        <input
                            id={FIELD_IDS.name}
                            name="name"
                            type="text"
                            autoComplete="name"
                            required
                            maxLength={80}
                            value={values.name}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            disabled={isSubmitting}
                            placeholder="Enter your full name"
                            aria-invalid={Boolean(errors.name)}
                            aria-describedby={
                                errors.name
                                    ? `${FIELD_IDS.name}-error`
                                    : undefined
                            }
                            className={inputClassName(Boolean(errors.name))}
                        />

                        <FieldError
                            id={`${FIELD_IDS.name}-error`}
                            message={errors.name}
                        />
                    </div>

                    <div>
                        <label
                            htmlFor={FIELD_IDS.email}
                            className={labelClassName}
                        >
                            Email Address{" "}
                            <span className="text-red-500" aria-hidden="true">
                                *
                            </span>
                        </label>

                        <input
                            id={FIELD_IDS.email}
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            maxLength={254}
                            value={values.email}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            disabled={isSubmitting}
                            placeholder="you@example.com"
                            aria-invalid={Boolean(errors.email)}
                            aria-describedby={
                                errors.email
                                    ? `${FIELD_IDS.email}-error`
                                    : undefined
                            }
                            className={inputClassName(Boolean(errors.email))}
                        />

                        <FieldError
                            id={`${FIELD_IDS.email}-error`}
                            message={errors.email}
                        />
                    </div>
                </div>

                <div>
                    <label
                        htmlFor={FIELD_IDS.subject}
                        className={labelClassName}
                    >
                        Subject{" "}
                        <span className="text-red-500" aria-hidden="true">
                            *
                        </span>
                    </label>

                    <input
                        id={FIELD_IDS.subject}
                        name="subject"
                        type="text"
                        required
                        maxLength={120}
                        value={values.subject}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        disabled={isSubmitting}
                        placeholder="What would you like to ask about?"
                        aria-invalid={Boolean(errors.subject)}
                        aria-describedby={
                            errors.subject
                                ? `${FIELD_IDS.subject}-error`
                                : undefined
                        }
                        className={inputClassName(Boolean(errors.subject))}
                    />

                    <FieldError
                        id={`${FIELD_IDS.subject}-error`}
                        message={errors.subject}
                    />
                </div>

                <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                        <label
                            htmlFor={FIELD_IDS.message}
                            className="block text-sm font-medium text-gray-700"
                        >
                            Message{" "}
                            <span className="text-red-500" aria-hidden="true">
                                *
                            </span>
                        </label>

                        <span
                            className={`text-xs ${
                                values.message.length > 2000
                                    ? "text-red-600"
                                    : "text-gray-400"
                            }`}
                        >
                            {values.message.length}/2000
                        </span>
                    </div>

                    <textarea
                        id={FIELD_IDS.message}
                        name="message"
                        rows={6}
                        required
                        maxLength={2000}
                        value={values.message}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        disabled={isSubmitting}
                        placeholder="Write your message here..."
                        aria-invalid={Boolean(errors.message)}
                        aria-describedby={
                            errors.message
                                ? `${FIELD_IDS.message}-error`
                                : undefined
                        }
                        className={`${inputClassName(
                            Boolean(errors.message)
                        )} min-h-36 resize-y`}
                    />

                    <FieldError
                        id={`${FIELD_IDS.message}-error`}
                        message={errors.message}
                    />
                </div>

                {draftStatus && (
                    <div
                        role={
                            draftStatus.type === "error" ? "alert" : "status"
                        }
                        aria-live="polite"
                        className={`flex items-start gap-3 rounded-2xl border p-4 ${
                            draftStatus.type === "error"
                                ? "border-red-200 bg-red-50"
                                : "border-emerald-200 bg-emerald-50"
                        }`}
                    >
                        {draftStatus.type === "error" ? (
                            <AlertCircle
                                className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                                aria-hidden="true"
                            />
                        ) : (
                            <CheckCircle2
                                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                                aria-hidden="true"
                            />
                        )}

                        <div className="min-w-0">
                            <p
                                className={`text-sm font-semibold ${
                                    draftStatus.type === "error"
                                        ? "text-red-800"
                                        : "text-emerald-800"
                                }`}
                            >
                                {draftStatus.title}
                            </p>
                            <p
                                className={`mt-1 text-sm leading-6 ${
                                    draftStatus.type === "error"
                                        ? "text-red-700"
                                        : "text-emerald-700"
                                }`}
                            >
                                {draftStatus.message}
                            </p>

                            {draftStatus.type === "success" && draftUrl && (
                                <a
                                    href={draftUrl}
                                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 underline underline-offset-2 transition hover:text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                                >
                                    Open the email draft again
                                </a>
                            )}
                        </div>
                    </div>
                )}

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        aria-busy={isSubmitting}
                        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200/70 transition hover:bg-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2
                                    className="h-4 w-4 animate-spin"
                                    aria-hidden="true"
                                />
                                Preparing Email Draft...
                            </>
                        ) : (
                            <>
                                <Send className="h-4 w-4" aria-hidden="true" />
                                Prepare Email Draft
                            </>
                        )}
                    </button>

                    <p className="text-xs leading-5 text-gray-500 sm:max-w-52 sm:text-right">
                        No message is transmitted from this page.
                    </p>
                </div>
            </form>
        </motion.section>
    );
}
