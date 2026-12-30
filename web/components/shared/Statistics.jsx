"use client";

import { useEffect, useState } from "react";
import CountUp from "react-countup";
import {
    GraduationCap,
    Users,
    CalendarDays,
} from "lucide-react";
import { useInView } from "react-intersection-observer";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const Statistics = () => {
    const { ref, inView } = useInView({
        triggerOnce: true,
        threshold: 0.3,
    });

    const [statistics, setStatistics] = useState([
        {
            id: 1,
            label: "Total Students",
            value: 0,
            suffix: "+",
            icon: GraduationCap,
            color: "bg-indigo-50 text-[#3730A3]",
        },
        {
            id: 2,
            label: "Total Teachers",
            value: 0,
            suffix: "+",
            icon: Users,
            color: "bg-sky-50 text-sky-600",
        },
        {
            id: 3,
            label: "School Activities",
            value: 0,
            suffix: "+",
            icon: CalendarDays,
            color: "bg-amber-50 text-amber-600",
        },
    ]);

    useEffect(() => {
        const fetchStatistics = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/statistics/public`
                );

                if (!response.ok) {
                    const errorData = await response.json().catch(() => null);

                    throw new Error(
                        errorData?.message || "Failed to fetch statistics"
                    );
                }

                const result = await response.json();

                if (result.success && result.data) {
                    setStatistics((prev) =>
                        prev.map((item) => {
                            if (item.id === 1) {
                                return {
                                    ...item,
                                    value: result.data.totalStudents || 0,
                                };
                            }

                            if (item.id === 2) {
                                return {
                                    ...item,
                                    value: result.data.totalTeachers || 0,
                                };
                            }

                            if (item.id === 3) {
                                return {
                                    ...item,
                                    value: result.data.totalActivities || 0,
                                };
                            }

                            return item;
                        })
                    );
                }
            } catch (error) {
                console.error("Statistics fetch error:", error);
            }
        };

        fetchStatistics();
    }, []);

    return (
        <section
            ref={ref}
            className="bg-white px-5 py-16 sm:px-8 lg:px-12"
        >
            <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-6">
                {statistics.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.id}
                            className="group flex items-center gap-5 rounded-2xl border border-indigo-50 bg-[#F8F7FF] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-100/50"
                        >
                            <div
                                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${item.color}`}
                            >
                                <Icon size={27} strokeWidth={1.8} />
                            </div>

                            <div>
                                <h2 className="text-3xl font-extrabold tracking-tight text-[#3730A3] sm:text-4xl">
                                    {inView ? (
                                        <CountUp
                                            end={item.value}
                                            duration={2.5}
                                            separator=","
                                        />
                                    ) : (
                                        "0"
                                    )}
                                    {item.suffix}
                                </h2>

                                <p className="mt-1 text-sm font-medium text-gray-500">
                                    {item.label}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
};

export default Statistics;