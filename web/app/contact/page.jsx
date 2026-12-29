import Link from "next/link";
import {
    ArrowUpRight,
    Mail,
    MapPin,
    Megaphone,
    MessageSquare,
    Phone,
    Ticket,
} from "lucide-react";
import ContactForm from "./ContactForm";

export const metadata = {
    title: "Contact Us",
    description:
        "Get in touch with School Diary using verified contact details or prepare an email draft from the contact form.",
};

const CONTACT_EMAIL = "info@schooldiary.com";
const CONTACT_PHONE = "+880 1000-000000";
const CONTACT_PHONE_HREF = "tel:+8801000000000";

export default function ContactPage() {
    return (
        <div className="min-h-screen bg-[#F8F7FF]">
            {/* Hero */}
            <section className="relative overflow-hidden px-4 pb-12 pt-28 sm:px-6 lg:px-8 lg:pb-16 lg:pt-36">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-[#38BDF8]/10 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-20 top-10 h-80 w-80 rounded-full bg-indigo-300/20 blur-3xl"
                />

                <header className="relative mx-auto max-w-6xl">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#3730A3] shadow-sm">
                            <MessageSquare
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Contact School Diary
                        </span>

                        <h1 className="mt-5 text-4xl font-extrabold leading-[1.12] tracking-tight text-[#1F2937] sm:text-5xl">
                            We’d love to{" "}
                            <span className="block text-[#3730A3]">
                                hear from you.
                            </span>
                        </h1>

                        <p className="mt-5 text-base leading-8 text-gray-600 sm:text-lg">
                            Have a question about School Diary or want to learn
                            more about the platform? Reach us through the
                            contact details below, or use the form to prepare
                            an email message.
                        </p>
                    </div>
                </header>
            </section>

            {/* Contact Information + Form */}
            <section
                aria-label="Contact information and message form"
                className="px-4 pb-20 sm:px-6 lg:px-8 lg:pb-24"
            >
                <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
                    <div className="space-y-5">
                        <section
                            aria-labelledby="contact-information-heading"
                            className="rounded-3xl border border-indigo-100/80 bg-white p-6 shadow-sm sm:p-7"
                        >
                            <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                                    <Mail
                                        className="h-5 w-5"
                                        aria-hidden="true"
                                    />
                                </span>

                                <div>
                                    <h2
                                        id="contact-information-heading"
                                        className="text-lg font-bold tracking-tight text-[#1F2937]"
                                    >
                                        Contact Information
                                    </h2>
                                    <p className="text-sm text-gray-500">
                                        Reach us directly using these details.
                                    </p>
                                </div>
                            </div>

                            <ul className="mt-6 space-y-3">
                                <li className="flex items-start gap-3.5 rounded-2xl border border-indigo-100/70 bg-[#F8F7FF]/70 p-4">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#3730A3] shadow-sm">
                                        <MapPin
                                            className="h-4.5 w-4.5"
                                            aria-hidden="true"
                                        />
                                    </span>

                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Location
                                        </p>
                                        <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
                                            School Campus, Bangladesh
                                        </p>
                                    </div>
                                </li>

                                <li className="flex items-start gap-3.5 rounded-2xl border border-indigo-100/70 bg-[#F8F7FF]/70 p-4">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#3730A3] shadow-sm">
                                        <Mail
                                            className="h-4.5 w-4.5"
                                            aria-hidden="true"
                                        />
                                    </span>

                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Email Address
                                        </p>
                                        <a
                                            href={`mailto:${CONTACT_EMAIL}`}
                                            className="mt-1 inline-block break-all text-sm font-semibold text-[#3730A3] underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2"
                                        >
                                            {CONTACT_EMAIL}
                                        </a>
                                    </div>
                                </li>

                                <li className="flex items-start gap-3.5 rounded-2xl border border-indigo-100/70 bg-[#F8F7FF]/70 p-4">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#3730A3] shadow-sm">
                                        <Phone
                                            className="h-4.5 w-4.5"
                                            aria-hidden="true"
                                        />
                                    </span>

                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Phone
                                        </p>
                                        <a
                                            href={CONTACT_PHONE_HREF}
                                            className="mt-1 inline-block text-sm font-semibold text-[#3730A3] underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2"
                                        >
                                            {CONTACT_PHONE}
                                        </a>
                                    </div>
                                </li>
                            </ul>
                        </section>

                        <section
                            aria-labelledby="quick-links-heading"
                            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#3730A3] via-indigo-700 to-indigo-600 p-6 text-white shadow-xl shadow-indigo-200/50 sm:p-7"
                        >
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-white/10 blur-2xl"
                            />

                            <div className="relative">
                                <h2
                                    id="quick-links-heading"
                                    className="text-lg font-bold tracking-tight"
                                >
                                    Looking for school updates?
                                </h2>

                                <p className="mt-2 text-sm leading-6 text-indigo-100/85">
                                    Visit the public Notice Board and
                                    Activities pages for the latest
                                    announcements and upcoming events.
                                </p>

                                <div className="mt-5 space-y-2.5">
                                    <Link
                                        href="/notices"
                                        className="group flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Megaphone
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                            Visit Notice Board
                                        </span>
                                        <ArrowUpRight
                                            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                            aria-hidden="true"
                                        />
                                    </Link>

                                    <Link
                                        href="/activities"
                                        className="group flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Ticket
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                            Explore Activities
                                        </span>
                                        <ArrowUpRight
                                            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </div>
                            </div>
                        </section>
                    </div>

                    <ContactForm contactEmail={CONTACT_EMAIL} />
                </div>
            </section>
        </div>
    );
}
