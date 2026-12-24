
"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  UserPlus,
  LayoutDashboard,
  GraduationCap,
  ArrowRight,
} from "lucide-react";

const steps = [
  {
    id: "01",
    title: "Get Your Account",
    description:
      "The school admin creates your account and provides secure access based on your role.",
    icon: UserPlus,
    color: "bg-indigo-50 text-[#3730A3]",
  },
  {
    id: "02",
    title: "Stay Connected",
    description:
      "Access your digital diary, attendance records, leave applications and school activities.",
    icon: LayoutDashboard,
    color: "bg-sky-50 text-sky-600",
  },
  {
    id: "03",
    title: "Make Learning Better",
    description:
      "Stay informed, communicate through updates and make every school day more organized.",
    icon: GraduationCap,
    color: "bg-amber-50 text-amber-600",
  },
];

const HowItWorks = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
      <div className="pointer-events-none absolute -left-32 bottom-0 h-72 w-72 rounded-full bg-[#38BDF8]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.7 }}
          className="mx-auto mb-16 max-w-2xl text-center"
        >
          <span className="inline-flex rounded-full border border-indigo-100 bg-[#F8F7FF] px-4 py-2 text-sm font-semibold text-[#3730A3]">
            Simple Process
          </span>

          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
            How Does It
            <span className="text-[#3730A3]"> Work?</span>
          </h2>

          <p className="mt-5 text-base leading-8 text-gray-500 sm:text-lg">
            Getting started with School Diary is simple.
            Follow three easy steps to stay connected with your school.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="relative grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">

          {/* Connecting Line */}
          <div className="absolute left-[16.66%] right-[16.66%] top-12 hidden border-t-2 border-dashed border-indigo-200 md:block" />

          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <motion.div
                key={step.id}
                initial={{
                  opacity: 0,
                  y: reduceMotion ? 0 : 35,
                }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.6,
                  delay: reduceMotion ? 0 : index * 0.15,
                }}
                className="relative z-10 flex flex-col items-center text-center"
              >
                {/* Icon */}
                <div className="relative mb-8 flex h-24 w-24 items-center justify-center rounded-[2rem] border-4 border-white bg-[#F8F7FF] shadow-lg shadow-indigo-100/60">
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-2xl ${step.color}`}
                  >
                    <Icon size={30} strokeWidth={1.8} />
                  </div>

                  <span className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#3730A3] text-xs font-bold text-white shadow-md">
                    {step.id}
                  </span>
                </div>

                {/* Content */}
                <div className="max-w-sm rounded-3xl border border-indigo-50 bg-[#F8F7FF] px-7 py-8 transition-all duration-300 hover:-translate-y-1 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-100/40">
                  <h3 className="text-xl font-bold text-[#1F2937]">
                    {step.title}
                  </h3>

                  <p className="mt-4 text-sm leading-7 text-gray-500">
                    {step.description}
                  </p>
                </div>

                {/* Arrow */}
                {index !== steps.length - 1 && (
                  <div className="mt-5 text-[#3730A3] md:hidden">
                    <ArrowRight className="rotate-90" size={22} />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default HowItWorks;
