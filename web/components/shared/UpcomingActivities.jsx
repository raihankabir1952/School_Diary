
"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CalendarDays, MapPin, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

const activities = [
  {
    id: 1,
    title: "Science Fair 2027",
    category: "Science & Innovation",
    date: "February 15, 2027",
    location: "School Campus",
    image:
      "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=900",
  },
  {
    id: 2,
    title: "Annual Sports Day",
    category: "Sports & Fitness",
    date: "February 22, 2027",
    location: "School Playground",
    image:
      "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=900",
  },
  {
    id: 3,
    title: "Cultural Program",
    category: "Arts & Culture",
    date: "March 05, 2027",
    location: "School Auditorium",
    image:
      "https://images.unsplash.com/photo-1503095396549-807759245b35?w=900",
  },
];

const UpcomingActivities = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section className="bg-[#F8F7FF] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
      <div className="mx-auto max-w-7xl">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.7 }}
          className="mb-14 flex flex-col justify-between gap-6 sm:flex-row sm:items-end"
        >
          <div className="max-w-2xl">
            <span className="inline-flex rounded-full border border-indigo-100 bg-white px-4 py-2 text-sm font-semibold text-[#3730A3]">
              School Life
            </span>

            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
              Upcoming
              <span className="text-[#3730A3]"> Activities</span>
            </h2>

            <p className="mt-5 text-base leading-8 text-gray-500 sm:text-lg">
              Discover upcoming events and exciting opportunities
              happening in our school community.
            </p>
          </div>

          <Link
            href="/activities"
            className="group inline-flex shrink-0 items-center gap-2 font-semibold text-[#3730A3] transition-colors hover:text-indigo-900"
          >
            View All Activities
            <ArrowUpRight
              size={19}
              className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </Link>
        </motion.div>

        {/* Activity Cards */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {activities.map((activity, index) => (
            <motion.article
              key={activity.id}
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
              whileHover={
                reduceMotion
                  ? {}
                  : { y: -7, transition: { duration: 0.25 } }
              }
              className="group overflow-hidden rounded-3xl border border-indigo-50 bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-indigo-100/50"
            >
              {/* Image */}
              <div className="relative h-56 overflow-hidden">
                <Image
                  src={activity.image}
                  alt={activity.title}
                  width={900}
                  height={224}
                  unoptimized
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />

                <span className="absolute left-5 top-5 rounded-full bg-white/95 px-4 py-2 text-xs font-bold text-[#3730A3] shadow-sm backdrop-blur-sm">
                  {activity.category}
                </span>
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-xl font-bold text-[#1F2937] transition-colors group-hover:text-[#3730A3]">
                  {activity.title}
                </h3>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <CalendarDays
                      size={17}
                      className="shrink-0 text-[#3730A3]"
                    />
                    {activity.date}
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    <MapPin
                      size={17}
                      className="shrink-0 text-[#3730A3]"
                    />
                    {activity.location}
                  </div>
                </div>

                <div className="mt-6 border-t border-indigo-50 pt-5">
                  <Link
                    href="/activities"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#3730A3] transition-all hover:gap-3"
                  >
                    Explore Activity
                    <ArrowUpRight size={17} />
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

      </div>
    </section>
  );
};

export default UpcomingActivities;
