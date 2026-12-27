
import { db } from "../../config/db.js";
import { ACTIVITY_STATUS } from "../activities/activity.model.js";
import { ATTENDANCE_STATUS } from "../attendance/attendance.model.js";
import { LEAVE_STATUS } from "../leaves/leave.model.js";

// Get today's date in Bangladesh timezone as YYYY-MM-DD.
const getTodayDate = () => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Dhaka",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(({ type, value }) => [type, value])
    );

    return `${values.year}-${values.month}-${values.day}`;
};

export const getStatistics = async () => {
    const studentsCollection = db.collection("students");
    const teachersCollection = db.collection("teachers");
    const usersCollection = db.collection("user");
    const classesCollection = db.collection("classes");
    const attendanceCollection = db.collection("attendance");
    const leavesCollection = db.collection("leaves");
    const activitiesCollection = db.collection("activities");

    const today = getTodayDate();

    const [
        totalStudents,
        totalTeachers,
        totalParents,
        totalClasses,
        attendanceSummary,
        pendingLeaves,
        totalActivities,
        recentStudents,
    ] = await Promise.all([
        studentsCollection.countDocuments({}),

        teachersCollection.countDocuments({}),

        usersCollection.countDocuments({
            userRole: "PARENT",
        }),

        classesCollection.countDocuments({}),

        attendanceCollection.aggregate([
            {
                $match: {
                    date: today,
                },
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    present: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", ATTENDANCE_STATUS.PRESENT] },
                                1,
                                0,
                            ],
                        },
                    },
                    absent: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", ATTENDANCE_STATUS.ABSENT] },
                                1,
                                0,
                            ],
                        },
                    },
                },
            },
            {
                $project: {
                    _id: 0,
                    total: 1,
                    present: 1,
                    absent: 1,
                },
            },
        ]).toArray(),

        leavesCollection.countDocuments({
            status: LEAVE_STATUS.PENDING,
        }),

        activitiesCollection.countDocuments({
            status: ACTIVITY_STATUS.PUBLISHED,
        }),

        studentsCollection
            .find(
                {},
                {
                    projection: {
                        _id: 0,
                        name: 1,
                        studentId: 1,
                        className: 1,
                        sectionName: 1,
                        createdAt: 1,
                    },
                }
            )
            .sort({ createdAt: -1 })
            .limit(5)
            .toArray(),
    ]);

    const attendance = attendanceSummary[0] || {
        total: 0,
        present: 0,
        absent: 0,
    };

    const attendancePercentage =
        attendance.total > 0
            ? Number(((attendance.present / attendance.total) * 100).toFixed(1))
            : 0;

    return {
        totalStudents,
        totalTeachers,
        totalParents,
        totalClasses,

        todayAttendance: {
            total: attendance.total,
            present: attendance.present,
            absent: attendance.absent,
            percentage: attendancePercentage,
        },

        pendingLeaves,
        totalActivities,
        recentStudents,
    };
};
