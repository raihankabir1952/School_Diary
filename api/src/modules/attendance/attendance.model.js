import { getDB } from "../../config/db.js";

const attendanceCollection = () => getDB().collection("attendance");
const studentsCollection = () => getDB().collection("students");
const countersCollection = () => getDB().collection("counters");

export const ATTENDANCE_STATUS = {
    PRESENT: "PRESENT",
    ABSENT: "ABSENT",
};

// Run during server startup. The unique studentId + date index is the
// database-level guarantee that a student is marked at most once per day.
// It also covers studentId + date lookups and date-sorted student history.
export const ensureAttendanceIndexes = async () => {
    await attendanceCollection().createIndex(
        { studentId: 1, date: 1 },
        {
            unique: true,
            name: "unique_student_attendance_per_date",
        }
    );

    await attendanceCollection().createIndex(
        { classId: 1, sectionId: 1, date: 1 },
        { name: "attendance_by_class_section_date" }
    );

    await attendanceCollection().createIndex(
        { attendanceId: 1 },
        { unique: true, name: "unique_attendance_id" }
    );

    await attendanceCollection().createIndex(
        { date: 1 },
        { name: "attendance_by_date" }
    );
};

// Generate Attendance ID (ATT-YYYY-NNN) using the counters collection.
export const generateAttendanceId = async () => {
    const year = new Date().getFullYear();

    const result = await countersCollection().findOneAndUpdate(
        { _id: `attendance-${year}` },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result?.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return `ATT-${year}-${serial}`;
};

// Get active students belonging to one class and section.
export const getActiveStudentsByClassSection = async (classId, sectionId) => {
    return await studentsCollection()
        .find(
            {
                classId,
                sectionId,
                accountStatus: "ACTIVE",
            },
            {
                projection: {
                    _id: 0,
                    studentId: 1,
                    name: 1,
                    image: 1,
                    classId: 1,
                    className: 1,
                    sectionId: 1,
                    sectionName: 1,
                    rollNumber: 1,
                    accountStatus: 1,
                },
            }
        )
        .sort({ rollNumber: 1, name: 1 })
        .toArray();
};

// Get attendance records for one class, section and date.
export const findAttendanceByClassSectionDate = async (
    classId,
    sectionId,
    date
) => {
    return await attendanceCollection()
        .find({ classId, sectionId, date })
        .sort({ studentName: 1, studentId: 1 })
        .toArray();
};

// Check whether any attendance was already submitted for a class/section/date.
export const findAttendanceConflict = async (classId, sectionId, date) => {
    return await attendanceCollection().findOne(
        { classId, sectionId, date },
        { projection: { _id: 0, attendanceId: 1, studentId: 1 } }
    );
};

// Check whether any of the submitted students already has attendance on date.
export const findStudentDateAttendance = async (studentIds, date) => {
    if (!Array.isArray(studentIds) || studentIds.length === 0) {
        return null;
    }

    return await attendanceCollection().findOne(
        {
            studentId: { $in: studentIds },
            date,
        },
        {
            projection: {
                _id: 0,
                attendanceId: 1,
                studentId: 1,
                date: 1,
            },
        }
    );
};

export const findAttendanceByAttendanceId = async (attendanceId) => {
    return await attendanceCollection().findOne({ attendanceId });
};

export const insertAttendanceRecords = async (records) => {
    return await attendanceCollection().insertMany(records, {
        ordered: true,
    });
};

// Remove records inserted by a failed batch. The optional createdAt guard
// ensures an attendanceId collision can never delete a pre-existing record.
export const deleteAttendanceByAttendanceIds = async (
    attendanceIds,
    createdAt = null
) => {
    if (!Array.isArray(attendanceIds) || attendanceIds.length === 0) {
        return 0;
    }

    const filter = {
        attendanceId: { $in: attendanceIds },
    };

    if (createdAt instanceof Date) {
        filter.createdAt = createdAt;
    }

    const result = await attendanceCollection().deleteMany(filter);

    return result.deletedCount;
};

export const updateAttendanceByAttendanceId = async (
    attendanceId,
    updateData
) => {
    const result = await attendanceCollection().findOneAndUpdate(
        { attendanceId },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        },
        { returnDocument: "after" }
    );

    return result?.value || result || null;
};

// Paginated attendance query used by Admin lists and student history.
export const getAttendancePage = async (
    filter,
    { skip = 0, limit = 20 } = {}
) => {
    const [records, total] = await Promise.all([
        attendanceCollection()
            .find(filter)
            .sort({ date: -1, createdAt: -1, studentId: 1 })
            .skip(skip)
            .limit(limit)
            .toArray(),

        attendanceCollection().countDocuments(filter),
    ]);

    return { records, total };
};

// Attendance totals for any filter (student history, student/parent/teacher views).
export const getAttendanceTotals = async (match = {}) => {
    const [totals] = await attendanceCollection()
        .aggregate([
            { $match: match },
            {
                $group: {
                    _id: null,
                    totalRecordedDays: { $sum: 1 },
                    presentDays: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", ATTENDANCE_STATUS.PRESENT] },
                                1,
                                0,
                            ],
                        },
                    },
                    absentDays: {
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
                    totalRecordedDays: 1,
                    presentDays: 1,
                    absentDays: 1,
                },
            },
        ])
        .toArray();

    return (
        totals || {
            totalRecordedDays: 0,
            presentDays: 0,
            absentDays: 0,
        }
    );
};

// Class/section-wise attendance breakdown for Admin reports.
export const getAttendanceBreakdown = async (match = {}) => {
    return await attendanceCollection()
        .aggregate([
            { $match: match },
            {
                $group: {
                    _id: {
                        classId: "$classId",
                        className: "$className",
                        sectionId: "$sectionId",
                        sectionName: "$sectionName",
                    },
                    totalRecordedDays: { $sum: 1 },
                    presentDays: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", ATTENDANCE_STATUS.PRESENT] },
                                1,
                                0,
                            ],
                        },
                    },
                    absentDays: {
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
                    classId: "$_id.classId",
                    className: "$_id.className",
                    sectionId: "$_id.sectionId",
                    sectionName: "$_id.sectionName",
                    totalRecordedDays: 1,
                    presentDays: 1,
                    absentDays: 1,
                },
            },
            {
                $sort: {
                    className: 1,
                    sectionName: 1,
                    classId: 1,
                    sectionId: 1,
                },
            },
        ])
        .toArray();
};

// ===== AI Assistant Read-Only Helpers =====

const roundPercentage = (present, total) => {
    if (!total || total <= 0) return 0;
    return Number(((present / total) * 100).toFixed(2));
};

// Daily attendance trend for a validated match filter.
export const getAttendanceDailyTrend = async (match = {}, maxDays = 60) => {
    return await attendanceCollection()
        .aggregate([
            { $match: match },
            {
                $group: {
                    _id: "$date",
                    totalRecorded: { $sum: 1 },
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
            { $sort: { _id: 1 } },
            {
                $project: {
                    _id: 0,
                    date: "$_id",
                    totalRecorded: 1,
                    present: 1,
                    absent: 1,
                    attendancePercentage: {
                        $cond: [
                            { $gt: ["$totalRecorded", 0] },
                            {
                                $round: [
                                    {
                                        $multiply: [
                                            {
                                                $divide: [
                                                    "$present",
                                                    "$totalRecorded",
                                                ],
                                            },
                                            100,
                                        ],
                                    },
                                    2,
                                ],
                            },
                            0,
                        ],
                    },
                },
            },
            { $limit: maxDays },
        ])
        .toArray();
};

// Students whose attendance percentage is at or below the threshold.
export const getLowAttendanceStudents = async ({
    classId,
    className,
    sectionId,
    sectionName,
    dateFrom,
    dateTo,
    threshold = 75,
    minDays = 5,
    limit = 10,
} = {}) => {
    const match = {};

    if (classId) match.classId = classId;
    if (className) {
        match.className = {
            $regex: `^${String(className).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            $options: "i",
        };
    }
    if (sectionId) match.sectionId = sectionId;
    if (sectionName) {
        match.sectionName = {
            $regex: `^${String(sectionName).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            $options: "i",
        };
    }

    if (dateFrom || dateTo) {
        match.date = {};
        if (dateFrom) match.date.$gte = dateFrom;
        if (dateTo) match.date.$lte = dateTo;
    }

    const rows = await attendanceCollection()
        .aggregate([
            { $match: match },
            {
                $group: {
                    _id: "$studentId",
                    studentName: { $first: "$studentName" },
                    className: { $first: "$className" },
                    sectionName: { $first: "$sectionName" },
                    classId: { $first: "$classId" },
                    sectionId: { $first: "$sectionId" },
                    totalRecordedDays: { $sum: 1 },
                    presentDays: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", ATTENDANCE_STATUS.PRESENT] },
                                1,
                                0,
                            ],
                        },
                    },
                    absentDays: {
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
            { $match: { totalRecordedDays: { $gte: minDays } } },
            {
                $addFields: {
                    attendancePercentage: {
                        $round: [
                            {
                                $multiply: [
                                    {
                                        $divide: [
                                            "$presentDays",
                                            "$totalRecordedDays",
                                        ],
                                    },
                                    100,
                                ],
                            },
                            2,
                        ],
                    },
                },
            },
            { $match: { attendancePercentage: { $lte: threshold } } },
            {
                $sort: {
                    attendancePercentage: 1,
                    absentDays: -1,
                    totalRecordedDays: -1,
                },
            },
            { $limit: limit },
            {
                $project: {
                    _id: 0,
                    studentId: "$_id",
                    studentName: 1,
                    className: 1,
                    sectionName: 1,
                    classId: 1,
                    sectionId: 1,
                    totalRecordedDays: 1,
                    presentDays: 1,
                    absentDays: 1,
                    attendancePercentage: 1,
                },
            },
        ])
        .toArray();

    return rows.map((row) => ({
        ...row,
        attendancePercentage: roundPercentage(
            row.presentDays,
            row.totalRecordedDays
        ),
    }));
};

// Distinct class/section pairs present in attendance records (Admin filters).
export const getAttendanceFilterPairs = async () => {
    return await attendanceCollection()
        .aggregate([
            {
                $group: {
                    _id: {
                        classId: "$classId",
                        className: "$className",
                        sectionId: "$sectionId",
                        sectionName: "$sectionName",
                    },
                },
            },
            {
                $project: {
                    _id: 0,
                    classId: "$_id.classId",
                    className: "$_id.className",
                    sectionId: "$_id.sectionId",
                    sectionName: "$_id.sectionName",
                },
            },
            {
                $sort: {
                    className: 1,
                    sectionName: 1,
                    classId: 1,
                    sectionId: 1,
                },
            },
        ])
        .toArray();
};
