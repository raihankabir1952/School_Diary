
"use client";

import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";

const Hero = () => {
  const reduceMotion = useReducedMotion();

  const fadeUp = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 30 },
    visible: { opacity: 1, y: 0 },
  };

  const transition = {
    duration: reduceMotion ? 0 : 0.7,
    ease: "easeOut",
  };

  return (
    <section className="relative overflow-hidden bg-[#F8F7FF] px-5 pb-20 pt-36 sm:px-8 lg:px-12 lg:pb-28 lg:pt-44">

      {/* Animated Background */}
      <motion.div
        className="pointer-events-none absolute -left-32 top-32 h-72 w-72 rounded-full bg-[#38BDF8]/10 blur-3xl"
        animate={
          reduceMotion
            ? {}
            : { x: [0, 35, 0], y: [0, 25, 0] }
        }
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-[#F59E0B]/10 blur-3xl"
        animate={
          reduceMotion
            ? {}
            : { x: [0, -30, 0], y: [0, -25, 0] }
        }
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative mx-auto grid max-w-[1400px] items-center gap-12 lg:grid-cols-2 lg:gap-8">

        {/* Left Content */}
        <div className="relative z-10 max-w-2xl">

          {/* Badge */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={transition}
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-4 py-2 shadow-sm"
          >
            <Sparkles size={16} className="text-[#F59E0B]" />
            <span className="text-sm font-semibold text-[#3730A3]">
              A Smarter Way to Learn & Grow
            </span>
          </motion.div>

          {/* Heading */}
          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ ...transition, delay: 0.15 }}
            className="text-4xl font-extrabold leading-[1.15] tracking-tight text-[#1F2937] sm:text-5xl lg:text-6xl"
          >
            Making School Life
            <span className="block text-[#3730A3]">
              Simpler & Smarter.
            </span>
          </motion.h1>

          {/* Description */}
          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ ...transition, delay: 0.3 }}
            className="mt-7 max-w-xl text-base leading-8 text-gray-600 sm:text-lg"
          >
            Bringing students, teachers, and parents together through one
            connected digital school diary. Stay informed, stay organized,
            and make every learning day count.
          </motion.p>

          {/* Buttons */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ ...transition, delay: 0.45 }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Link
              href="/activities"
              className="group inline-flex items-center gap-3 rounded-full bg-[#3730A3] px-7 py-4 font-semibold text-white shadow-lg shadow-indigo-200 transition duration-300 hover:-translate-y-1 hover:bg-indigo-900"
            >
              Explore Activities
              <ArrowRight
                size={19}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>

            <Link
              href="/about"
              className="rounded-full border border-indigo-200 bg-white px-7 py-4 font-semibold text-[#3730A3] transition duration-300 hover:border-[#3730A3] hover:bg-indigo-50"
            >
              Learn More
            </Link>
          </motion.div>

          {/* Bottom Text */}
          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ ...transition, delay: 0.6 }}
            className="mt-8 text-sm text-gray-500"
          >
            One platform. Five roles. One connected school community.
          </motion.p>
        </div>

        {/* Right Illustration */}
        <motion.div
          initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: reduceMotion ? 0 : 1, delay: 0.3 }}
          className="relative mx-auto w-full max-w-[580px]"
        >
          <div className="absolute inset-10 rounded-full bg-[#38BDF8]/10 blur-3xl" />

          <motion.div
            className="relative aspect-[4/3] w-full"
            animate={
              reduceMotion
                ? {}
                : { y: [0, -12, 0] }
            }
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <Image
              src="/images/hero-illustration.png"
              alt="Creative 3D educational objects"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-contain"
            />
          </motion.div>

          {/* Floating Label */}
          <motion.div
            initial={{ opacity: 0, x: reduceMotion ? 0 : -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.7, delay: 0.8 }}
            className="absolute -bottom-2 left-0 rounded-2xl border border-white bg-white/90 px-5 py-3 shadow-xl backdrop-blur-sm sm:bottom-4 sm:-left-5"
          >
            <p className="text-xs font-medium text-gray-500">
              Learning Together
            </p>
            <p className="mt-1 font-bold text-[#3730A3]">
              Growing Every Day
            </p>
          </motion.div>
        </motion.div>

      </div>
    </section>
  );
};

export default Hero;
