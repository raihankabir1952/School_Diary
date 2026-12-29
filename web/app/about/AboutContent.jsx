"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
    ArrowRight,
    ArrowUpRight,
    Award,
    BookOpen,
    CalendarDays,
    CheckCircle2,
    ClipboardCheck,
    CreditCard,
    Eye,
    GraduationCap,
    HeartHandshake,
    LayoutDashboard,
    Megaphone,
    NotebookPen,
    School,
    ShieldCheck,
    Sparkles,
    Target,
    UserCheck,
    Users,
} from "lucide-react";

const heroRoles = [
    {
        title: "Students",
        description: "Learning in view",
        icon: GraduationCap,
    },
    {
        title: "Teachers",
        description: "Classroom in sync",
        icon: UserCheck,
    },
    {
        title: "Parents",
        description: "Updates close at hand",
        icon: HeartHandshake,
    },
    {
        title: "Administrators",
        description: "Oversight in one place",
        icon: LayoutDashboard,
    },
];

const heroHighlights = [
    {
        label: "Digital Diary",
        detail: "Lessons & homework",
        icon: BookOpen,
    },
    {
        label: "Notice Board",
        detail: "School updates",
        icon: Megaphone,
    },
    {
        label: "Activities",
        detail: "Events & programs",
        icon: CalendarDays,
    },
];

const glanceItems = [
    {
        title: "Digital Diary",
        description: "Lessons, classwork and homework in one place.",
        icon: BookOpen,
        color: "bg-indigo-50 text-[#3730A3]",
    },
    {
        title: "Attendance",
        description: "Daily records that are easy to review.",
        icon: ClipboardCheck,
        color: "bg-sky-50 text-sky-600",
    },
    {
        title: "Exams & Results",
        description: "Marks and results organized clearly.",
        icon: Award,
        color: "bg-amber-50 text-amber-600",
    },
    {
        title: "Notices & Activities",
        description: "School updates and events kept visible.",
        icon: Megaphone,
        color: "bg-purple-50 text-purple-600",
    },
];

const aboutPoints = [
    "Student and teacher records",
    "Daily diary and homework",
    "Attendance and exam results",
    "Notices, activities and payments",
];

const features = [
    {
        title: "Student Management",
        description:
            "Keep student profiles and academic information organized in one central place.",
        icon: Users,
        iconBg: "bg-indigo-50",
        iconColor: "text-[#3730A3]",
    },
    {
        title: "Teacher Management",
        description:
            "Maintain teacher profiles and classroom responsibilities in an organized system.",
        icon: UserCheck,
        iconBg: "bg-sky-50",
        iconColor: "text-sky-600",
    },
    {
        title: "Digital Diary",
        description:
            "Record daily lessons, classwork, homework and instructions for easy reference.",
        icon: BookOpen,
        iconBg: "bg-amber-50",
        iconColor: "text-amber-600",
    },
    {
        title: "Attendance Management",
        description:
            "Track daily attendance and review attendance history with clarity.",
        icon: ClipboardCheck,
        iconBg: "bg-emerald-50",
        iconColor: "text-emerald-600",
    },
    {
        title: "Homework Management",
        description:
            "Share homework, keep due work visible and help students stay on track.",
        icon: NotebookPen,
        iconBg: "bg-rose-50",
        iconColor: "text-rose-600",
    },
    {
        title: "Exam & Result Management",
        description:
            "Manage exams, marks and results so academic progress is easier to follow.",
        icon: Award,
        iconBg: "bg-violet-50",
        iconColor: "text-violet-600",
    },
    {
        title: "Payment Management",
        description:
            "Support online school fee payments and keep payment and receipt records organized.",
        icon: CreditCard,
        iconBg: "bg-teal-50",
        iconColor: "text-teal-600",
    },
    {
        title: "Notice Board",
        description:
            "Publish announcements and keep the whole school informed with timely notices.",
        icon: Megaphone,
        iconBg: "bg-orange-50",
        iconColor: "text-orange-600",
    },
    {
        title: "School Activities",
        description:
            "Share upcoming events, programs and extracurricular activities happening in school life.",
        icon: CalendarDays,
        iconBg: "bg-fuchsia-50",
        iconColor: "text-fuchsia-600",
    },
    {
        title: "Parent Portal",
        description:
            "Connect parents with their child’s school day through accessible updates and records.",
        icon: HeartHandshake,
        iconBg: "bg-indigo-50",
        iconColor: "text-indigo-600",
    },
];

const audiences = [
    {
        role: "Students",
        icon: GraduationCap,
        iconColor: "bg-indigo-50 text-[#3730A3]",
        summary:
            "Keep track of what to learn, what is due and what is coming next.",
        points: [
            "Review daily lessons and homework",
            "Check attendance and exam results",
            "Follow notices and school activities",
        ],
    },
    {
        role: "Teachers",
        icon: UserCheck,
        iconColor: "bg-sky-50 text-sky-600",
        summary:
            "Bring everyday classroom tasks into one organized workflow.",
        points: [
            "Record attendance and daily diary entries",
            "Share homework and manage exam marks",
            "Stay connected through notices and activities",
        ],
    },
    {
        role: "Parents",
        icon: HeartHandshake,
        iconColor: "bg-amber-50 text-amber-600",
        summary:
            "Stay close to your child’s school day, even from home.",
        points: [
            "View attendance, diary entries and homework",
            "Follow exam results and class routines",
            "Stay updated on notices and activities",
        ],
    },
    {
        role: "Administrators",
        icon: LayoutDashboard,
        iconColor: "bg-emerald-50 text-emerald-600",
        summary:
            "See the bigger picture while keeping daily operations organized.",
        points: [
            "Maintain student and teacher profiles",
            "Coordinate notices, activities and payments",
            "Organize academic records and routines",
        ],
    },
];

const badgeClassName =
    "inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#3730A3] shadow-sm";

const primaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-full bg-[#3730A3] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition duration-300 hover:-translate-y-0.5 hover:bg-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2";

const secondaryButtonClassName =
    "inline-flex items-center justify-center gap-2 rounded-full border border-indigo-200 bg-white px-6 py-3 text-sm font-semibold text-[#3730A3] transition duration-300 hover:-translate-y-0.5 hover:border-[#3730A3] hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2";

const Reveal = ({
    children,
    className = "",
    delay = 0,
    reduceMotion = false,
    amount = 0.15,
}) => (
    <motion.div
        initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount }}
        transition={{
            duration: reduceMotion ? 0 : 0.55,
            delay: reduceMotion ? 0 : delay,
            ease: "easeOut",
        }}
        className={className}
    >
        {children}
    </motion.div>
);

export default function AboutContent() {
    const reduceMotion = useReducedMotion();

    return (
        <div className="min-h-screen bg-[#F8F7FF]">
            {/* Hero */}
            <section className="relative overflow-hidden bg-[#F8F7FF] px-4 pb-16 pt-28 sm:px-6 lg:px-8 lg:pb-24 lg:pt-36">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-[#38BDF8]/10 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-indigo-300/20 blur-3xl"
                />

                <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
                    <div className="max-w-2xl">
                        <motion.div
                            initial={{ opacity: 0, y: reduceMotion ? 0 : 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: reduceMotion ? 0 : 0.5,
                                ease: "easeOut",
                            }}
                        >
                            <span className={badgeClassName}>
                                <Sparkles
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                About School Diary
                            </span>
                        </motion.div>

                        <motion.h1
                            initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: reduceMotion ? 0 : 0.55,
                                delay: reduceMotion ? 0 : 0.08,
                                ease: "easeOut",
                            }}
                            className="mt-5 text-4xl font-extrabold leading-[1.12] tracking-tight text-[#1F2937] sm:text-5xl lg:text-[3.4rem]"
                        >
                            A clearer school day,{" "}
                            <span className="block text-[#3730A3]">
                                for the whole school community.
                            </span>
                        </motion.h1>

                        <motion.p
                            initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: reduceMotion ? 0 : 0.55,
                                delay: reduceMotion ? 0 : 0.16,
                                ease: "easeOut",
                            }}
                            className="mt-6 max-w-xl text-base leading-8 text-gray-600 sm:text-lg"
                        >
                            School Diary is a digital school management
                            platform that brings students, teachers, parents
                            and administrators together. From daily lessons
                            and attendance to notices, activities and results,
                            important school information stays connected and
                            easy to reach.
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: reduceMotion ? 0 : 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: reduceMotion ? 0 : 0.55,
                                delay: reduceMotion ? 0 : 0.24,
                                ease: "easeOut",
                            }}
                            className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
                        >
                            <a href="#features" className={primaryButtonClassName}>
                                Explore Key Features
                                <ArrowRight
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </a>

                            <Link
                                href="/contact"
                                className={secondaryButtonClassName}
                            >
                                Contact Us
                                <ArrowUpRight
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                            </Link>
                        </motion.div>

                        <motion.p
                            initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: reduceMotion ? 0 : 0.5,
                                delay: reduceMotion ? 0 : 0.32,
                                ease: "easeOut",
                            }}
                            className="mt-6 text-sm text-gray-500"
                        >
                            One platform for students, teachers, parents and
                            administrators.
                        </motion.p>
                    </div>

                    <motion.div
                        initial={{
                            opacity: 0,
                            scale: reduceMotion ? 1 : 0.96,
                            y: reduceMotion ? 0 : 18,
                        }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{
                            duration: reduceMotion ? 0 : 0.65,
                            delay: reduceMotion ? 0 : 0.16,
                            ease: "easeOut",
                        }}
                        className="relative mx-auto w-full max-w-xl"
                    >
                        <div
                            aria-hidden="true"
                            className="absolute -inset-4 rounded-[2.5rem] bg-indigo-200/30 blur-2xl"
                        />

                        <div className="relative rounded-[2rem] border border-indigo-100 bg-white p-5 shadow-xl shadow-indigo-100/60 sm:p-7">
                            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#3730A3] via-indigo-700 to-indigo-500 p-6 text-white sm:p-7">
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-white/10 blur-2xl"
                                />

                                <div className="relative flex items-start justify-between gap-4">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">
                                            School Diary
                                        </p>
                                        <p className="mt-2 text-xl font-bold leading-snug sm:text-2xl">
                                            One connected school community
                                        </p>
                                    </div>

                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                                        <School
                                            className="h-5 w-5"
                                            aria-hidden="true"
                                        />
                                    </span>
                                </div>

                                <div className="relative mt-6 grid grid-cols-2 gap-3">
                                    {heroRoles.map((role) => {
                                        const Icon = role.icon;

                                        return (
                                            <div
                                                key={role.title}
                                                className="rounded-2xl border border-white/10 bg-white/10 p-3.5 backdrop-blur-sm"
                                            >
                                                <Icon
                                                    className="h-5 w-5 text-indigo-100"
                                                    aria-hidden="true"
                                                />
                                                <p className="mt-3 text-sm font-bold">
                                                    {role.title}
                                                </p>
                                                <p className="mt-0.5 text-xs leading-5 text-indigo-100/80">
                                                    {role.description}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="mt-4 grid gap-3 sm:grid-cols-3">
                                {heroHighlights.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <div
                                            key={item.label}
                                            className="rounded-2xl border border-indigo-100/80 bg-[#F8F7FF] p-4"
                                        >
                                            <Icon
                                                className="h-4 w-4 text-[#3730A3]"
                                                aria-hidden="true"
                                            />
                                            <p className="mt-2.5 text-sm font-bold text-[#1F2937]">
                                                {item.label}
                                            </p>
                                            <p className="mt-0.5 text-xs leading-5 text-gray-500">
                                                {item.detail}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* What is School Diary? */}
            <section className="overflow-hidden bg-white px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
                <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
                    <Reveal reduceMotion={reduceMotion}>
                        <span className={badgeClassName}>
                            <School
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            What is School Diary?
                        </span>

                        <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
                            One shared place for
                            <span className="block text-[#3730A3]">
                                everyday school life.
                            </span>
                        </h2>

                        <div className="mt-5 space-y-4 text-base leading-8 text-gray-600">
                            <p>
                                School Diary is a school student digital diary
                                and management platform. It gives each member
                                of the school community a clear view of the
                                information that matters to them, without
                                relying on scattered notices or separate
                                records.
                            </p>
                            <p>
                                Students can follow lessons, homework and
                                results. Teachers can organize classroom tasks.
                                Parents can stay informed about their
                                child’s progress and school updates. And
                                administrators can keep school-wide records and
                                communication in one connected system.
                            </p>
                        </div>

                        <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                            {aboutPoints.map((point) => (
                                <li
                                    key={point}
                                    className="flex items-start gap-2.5 rounded-xl border border-indigo-100/80 bg-[#F8F7FF] px-3.5 py-3 text-sm font-medium text-gray-700"
                                >
                                    <CheckCircle2
                                        className="mt-0.5 h-4 w-4 shrink-0 text-[#3730A3]"
                                        aria-hidden="true"
                                    />
                                    {point}
                                </li>
                            ))}
                        </ul>
                    </Reveal>

                    <Reveal
                        delay={0.12}
                        reduceMotion={reduceMotion}
                        className="relative"
                    >
                        <div
                            aria-hidden="true"
                            className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-indigo-100/80 blur-2xl"
                        />

                        <div className="relative rounded-3xl border border-indigo-100 bg-[#F8F7FF] p-6 shadow-lg shadow-indigo-100/40 sm:p-7">
                            <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#3730A3] text-white shadow-md shadow-indigo-200">
                                    <BookOpen
                                        className="h-5 w-5"
                                        aria-hidden="true"
                                    />
                                </span>

                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3730A3]">
                                        At a glance
                                    </p>
                                    <p className="text-lg font-bold text-[#1F2937]">
                                        School Diary at a glance
                                    </p>
                                </div>
                            </div>

                            <div className="mt-6 space-y-3">
                                {glanceItems.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <div
                                            key={item.title}
                                            className="flex items-start gap-3.5 rounded-2xl border border-indigo-100/70 bg-white p-4 shadow-sm"
                                        >
                                            <span
                                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.color}`}
                                            >
                                                <Icon
                                                    className="h-5 w-5"
                                                    aria-hidden="true"
                                                />
                                            </span>

                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-[#1F2937]">
                                                    {item.title}
                                                </p>
                                                <p className="mt-1 text-sm leading-6 text-gray-500">
                                                    {item.description}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* Mission & Vision */}
            <section className="bg-[#F8F7FF] px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
                <div className="mx-auto max-w-6xl">
                    <Reveal
                        reduceMotion={reduceMotion}
                        className="mx-auto max-w-2xl text-center"
                    >
                        <span className={badgeClassName}>
                            <Target
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Purpose & Direction
                        </span>

                        <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
                            Why School Diary exists
                        </h2>

                        <p className="mt-4 text-base leading-8 text-gray-500">
                            A simple idea guides the platform: school
                            information should be clear, connected and easy to
                            act on.
                        </p>
                    </Reveal>

                    <div className="mt-10 grid gap-5 md:grid-cols-2">
                        <Reveal reduceMotion={reduceMotion}>
                            <article className="relative h-full overflow-hidden rounded-3xl bg-gradient-to-br from-[#3730A3] via-indigo-700 to-indigo-600 p-7 text-white shadow-xl shadow-indigo-200/50 sm:p-9">
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl"
                                />
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-fuchsia-300/10 blur-2xl"
                                />

                                <div className="relative">
                                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                                        <Target
                                            className="h-6 w-6"
                                            aria-hidden="true"
                                        />
                                    </span>

                                    <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">
                                        Our Mission
                                    </p>

                                    <h3 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                                        Make school management simpler and
                                        more connected.
                                    </h3>

                                    <p className="mt-4 text-sm leading-7 text-indigo-100/85 sm:text-base">
                                        We aim to simplify everyday school
                                        management by giving every member of
                                        the school community a clear, connected
                                        way to share information, track
                                        progress and stay involved.
                                    </p>
                                </div>
                            </article>
                        </Reveal>

                        <Reveal delay={0.1} reduceMotion={reduceMotion}>
                            <article className="relative h-full overflow-hidden rounded-3xl border border-indigo-100 bg-white p-7 shadow-lg shadow-indigo-100/40 sm:p-9">
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-50 blur-2xl"
                                />

                                <div className="relative">
                                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                                        <Eye
                                            className="h-6 w-6"
                                            aria-hidden="true"
                                        />
                                    </span>

                                    <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#3730A3]">
                                        Our Vision
                                    </p>

                                    <h3 className="mt-2 text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                                        A school day where everyone stays
                                        informed.
                                    </h3>

                                    <p className="mt-4 text-sm leading-7 text-gray-600 sm:text-base">
                                        We envision a school day where
                                        communication is clear, records are
                                        easy to reach and students, teachers,
                                        parents and administrators can focus on
                                        teaching, learning and growth.
                                    </p>
                                </div>
                            </article>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* Key Features */}
            <section
                id="features"
                className="scroll-mt-24 bg-white px-4 py-20 sm:px-6 lg:px-8 lg:py-24"
            >
                <div className="mx-auto max-w-6xl">
                    <Reveal
                        reduceMotion={reduceMotion}
                        className="mx-auto max-w-2xl text-center"
                    >
                        <span className={badgeClassName}>
                            <Sparkles
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Key Features
                        </span>

                        <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
                            Ten connected tools for a
                            <span className="text-[#3730A3]">
                                {" "}
                                smoother school day.
                            </span>
                        </h2>

                        <p className="mt-4 text-base leading-8 text-gray-500">
                            From daily classroom work to school-wide
                            communication, each feature keeps important
                            information clear and accessible.
                        </p>
                    </Reveal>

                    <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {features.map((feature, index) => {
                            const Icon = feature.icon;

                            return (
                                <motion.article
                                    key={feature.title}
                                    initial={{
                                        opacity: 0,
                                        y: reduceMotion ? 0 : 20,
                                    }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.15 }}
                                    transition={{
                                        duration: reduceMotion ? 0 : 0.45,
                                        delay: reduceMotion
                                            ? 0
                                            : (index % 5) * 0.06,
                                        ease: "easeOut",
                                    }}
                                    whileHover={
                                        reduceMotion ? {} : { y: -5 }
                                    }
                                    className="group flex h-full flex-col rounded-2xl border border-indigo-100/80 bg-[#F8F7FF]/80 p-5 transition-shadow duration-300 hover:border-indigo-200 hover:bg-white hover:shadow-lg hover:shadow-indigo-100/60"
                                >
                                    <span
                                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${feature.iconBg}`}
                                    >
                                        <Icon
                                            className={`h-5 w-5 ${feature.iconColor}`}
                                            aria-hidden="true"
                                        />
                                    </span>

                                    <h3 className="mt-4 text-base font-bold leading-snug text-[#1F2937] transition-colors group-hover:text-[#3730A3]">
                                        {feature.title}
                                    </h3>

                                    <p className="mt-2 text-sm leading-6 text-gray-500">
                                        {feature.description}
                                    </p>
                                </motion.article>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Who It Helps */}
            <section className="bg-[#F8F7FF] px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
                <div className="mx-auto max-w-6xl">
                    <Reveal
                        reduceMotion={reduceMotion}
                        className="mx-auto max-w-2xl text-center"
                    >
                        <span className={badgeClassName}>
                            <Users
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            />
                            Who It Helps
                        </span>

                        <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl">
                            Built for every role in the
                            <span className="text-[#3730A3]">
                                {" "}
                                school community.
                            </span>
                        </h2>

                        <p className="mt-4 text-base leading-8 text-gray-500">
                            Each person sees the school day from a different
                            perspective. School Diary gives everyone a useful
                            view of the information they need.
                        </p>
                    </Reveal>

                    <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {audiences.map((audience, index) => {
                            const Icon = audience.icon;

                            return (
                                <motion.article
                                    key={audience.role}
                                    initial={{
                                        opacity: 0,
                                        y: reduceMotion ? 0 : 24,
                                    }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.15 }}
                                    transition={{
                                        duration: reduceMotion ? 0 : 0.5,
                                        delay: reduceMotion
                                            ? 0
                                            : index * 0.08,
                                        ease: "easeOut",
                                    }}
                                    whileHover={
                                        reduceMotion ? {} : { y: -6 }
                                    }
                                    className="flex h-full flex-col rounded-3xl border border-indigo-100/80 bg-white p-6 shadow-sm transition-shadow duration-300 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-100/50"
                                >
                                    <span
                                        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${audience.iconColor}`}
                                    >
                                        <Icon
                                            className="h-6 w-6"
                                            aria-hidden="true"
                                        />
                                    </span>

                                    <h3 className="mt-5 text-xl font-bold text-[#1F2937]">
                                        {audience.role}
                                    </h3>

                                    <p className="mt-2 text-sm leading-6 text-gray-500">
                                        {audience.summary}
                                    </p>

                                    <ul className="mt-5 space-y-2.5 border-t border-indigo-50 pt-5">
                                        {audience.points.map((point) => (
                                            <li
                                                key={point}
                                                className="flex items-start gap-2.5 text-sm leading-6 text-gray-600"
                                            >
                                                <CheckCircle2
                                                    className="mt-0.5 h-4 w-4 shrink-0 text-[#3730A3]"
                                                    aria-hidden="true"
                                                />
                                                <span>{point}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </motion.article>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Closing CTA */}
            <section className="bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                <Reveal
                    reduceMotion={reduceMotion}
                    className="mx-auto max-w-6xl"
                >
                    <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#3730A3] via-indigo-700 to-indigo-600 px-6 py-12 text-center text-white shadow-xl shadow-indigo-200/60 sm:px-10 lg:px-16 lg:py-16">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-3xl"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-fuchsia-300/10 blur-3xl"
                        />

                        <div className="relative mx-auto max-w-2xl">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-50">
                                <ShieldCheck
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Explore School Diary
                            </span>

                            <h2 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
                                See what’s happening across the school
                                community.
                            </h2>

                            <p className="mt-4 text-base leading-8 text-indigo-100/85">
                                Visit the Notice Board for official updates,
                                browse Activities for upcoming events, or get
                                in touch with us for more information.
                            </p>

                            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
                                <Link
                                    href="/notices"
                                    className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#3730A3] shadow-lg shadow-indigo-900/20 transition duration-300 hover:-translate-y-0.5 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#3730A3]"
                                >
                                    Visit Notice Board
                                    <ArrowRight
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </Link>

                                <Link
                                    href="/activities"
                                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#3730A3]"
                                >
                                    Explore Activities
                                    <ArrowUpRight
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </Link>

                                <Link
                                    href="/contact"
                                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#3730A3]"
                                >
                                    Contact Us
                                    <ArrowUpRight
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </div>
                        </div>
                    </div>
                </Reveal>
            </section>
        </div>
    );
}
