
"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  ClipboardCheck,
  CalendarCheck,
  CalendarDays,
  ArrowUpRight,
} from "lucide-react";

const features = [
  {
    id: 1,
    title: "Digital Diary",
    description:
      "Access daily lessons, class activities, homework and important instructions in one place.",
    icon: BookOpen,
    iconBg: "bg-indigo-50",
    iconColor: "text-[#3730A3]",
  },
  {
    id: 2,
    title: "Smart Attendance",
    description:
      "Keep track of student attendance, daily records and attendance history easily.",
    icon: ClipboardCheck,
    iconBg: "bg-sky-50",
    iconColor: "text-sky-600",
  },
  {
    id: 3,
    title: "Leave Management",
    description:
      "Submit leave applications, review application details and track their status.",
    icon: CalendarCheck,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
  },
  {
    id: 4,
    title: "School Activities",
    description:
      "Stay informed about upcoming school events, programs and extracurricular activities.",
    icon: CalendarDays,
    iconBg: "bg-purple-50",
    iconColor: "text-purple-600",
  },
];

const Features = () => {
  const reduceMotion = useReducedMotion();

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reduceMotion ? 0 : 0.15,
      },
    },
  };

  const cardVariants = {
    hidden: {
      opacity: 0,
      y: reduceMotion ? 0 : 35,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.6,
        ease: "easeOut",
      },
    },
  };

  return (
    <section className="relative overflow-hidden bg-[#F8F7FF] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">

      {/* Background Decoration */}
      <div className="pointer-events-none absolute -right-32 top-20 h-72 w-72 rounded-full bg-[#38BDF8]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl">

        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: reduceMotion ? 0 : 0.7 }}
          className="mx-auto mb-14 max-w-2xl text-center"
        >
          <span className="inline-flex rounded-full border border-indigo-100 bg-white px-4 py-2 text-sm font-semibold text-[#3730A3]">
            What We Offer
          </span>

          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
            Everything Your School Needs,
            <span className="block text-[#3730A3]">
              All in One Place.
            </span>
          </h2>

          <p className="mt-5 text-base leading-8 text-gray-500 sm:text-lg">
            Simplify everyday school activities with smart tools designed
            to connect students, teachers and parents.
          </p>
        </motion.div>

        {/* Feature Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <motion.div
                key={feature.id}
                variants={cardVariants}
                whileHover={
                  reduceMotion
                    ? {}
                    : { y: -8, transition: { duration: 0.25 } }
                }
                className="group relative rounded-3xl border border-indigo-50 bg-white p-7 shadow-sm transition-shadow duration-300 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-100/50"
              >
                {/* Icon */}
                <div
                  className={`mb-7 flex h-14 w-14 items-center justify-center rounded-2xl ${feature.iconBg}`}
                >
                  <Icon
                    size={27}
                    strokeWidth={1.8}
                    className={feature.iconColor}
                  />
                </div>

                {/* Content */}
                <h3 className="text-xl font-bold text-[#1F2937] transition-colors group-hover:text-[#3730A3]">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-500">
                  {feature.description}
                </p>

                {/* Decorative Arrow */}
                <div className="mt-7 flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-[#3730A3] transition-all duration-300 group-hover:translate-x-1 group-hover:bg-[#3730A3] group-hover:text-white">
                  <ArrowUpRight size={18} />
                </div>
              </motion.div>
            );
          })}
        </motion.div>

      </div>
    </section>
  );
};

export default Features;
