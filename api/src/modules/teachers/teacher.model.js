
import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const teachersCollection = db.collection("teachers");
const countersCollection = db.collection("counters");

export const generateTeacherCredentials = async () => {
    const year = new Date().getFullYear();

    const result = await countersCollection.findOneAndUpdate(
        { _id: "teacher" },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return {
        teacherId: `TCH-${year}-${serial}`,
        loginEmail: `teacher${serial}@schooldiary.com`,
    };
};

export const createTeacher = async (teacherData) => {
    const now = new Date();

    const result = await teachersCollection.insertOne({
        ...teacherData,
        createdAt: now,
        updatedAt: now,
    });

    return await teachersCollection.findOne({
        _id: result.insertedId,
    });
};

export const getTeachersPage = async ({
    search,
    designation,
    className,
    sectionName,
    accountStatus,
    page,
    limit,
}) => {
    const filter = {};

    if (search) {
        filter.$or = [
            { teacherId: { $regex: search, $options: "i" } },
            { name: { $regex: search, $options: "i" } },
        ];
    }

    if (designation) filter.designation = designation;
    if (accountStatus) filter.accountStatus = accountStatus;

    // Legacy filters: retained for existing teacher records.
    if (className) {
        filter.assignedClasses = className;
    }

    if (sectionName) {
        filter.assignedSections = sectionName;
    }

    const skip = (page - 1) * limit;

    const [teachers, total] = await Promise.all([
        teachersCollection
            .find(filter, {
                projection: {
                    teacherId: 1,
                    name: 1,
                    image: 1,
                    designation: 1,
                    phone: 1,
                    assignedAssignments: 1,
                    assignedClasses: 1,
                    assignedSections: 1,
                    assignedSubjects: 1,
                    accountStatus: 1,
                },
            })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),

        teachersCollection.countDocuments(filter),
    ]);

    const [designations, classes, sections] = await Promise.all([
        teachersCollection.distinct("designation"),
        teachersCollection.distinct("assignedClasses"),
        teachersCollection.distinct("assignedSections"),
    ]);

    return {
        teachers,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
        filters: {
            designations: designations.filter(Boolean).sort(),
            classes: classes.filter(Boolean).sort(),
            sections: sections.filter(Boolean).sort(),
        },
    };
};

export const getTeacherById = async (teacherId) => {
    return await teachersCollection.findOne({ teacherId });
};

export const getTeacherByUserId = async (userId) => {
    return await teachersCollection.findOne({ userId });
};

export const getLoginEmailByUserId = async (userId) => {
    if (!ObjectId.isValid(userId)) return null;

    const user = await db.collection("user").findOne(
        { _id: new ObjectId(userId) },
        { projection: { email: 1, _id: 0 } }
    );

    return user?.email || null;
};

export const updateTeacherByTeacherId = async (
    teacherId,
    updateData
) => {
    await teachersCollection.updateOne(
        { teacherId },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        }
    );

    return await getTeacherById(teacherId);
};

export const setUserBanned = async (userId, banned) => {
    if (!ObjectId.isValid(userId)) {
        throw new Error("Invalid user ID.");
    }

    return await db.collection("user").updateOne(
        { _id: new ObjectId(userId) },
        {
            $set: {
                banned,
                updatedAt: new Date(),
            },
        }
    );
};

// ===== AI Assistant Read-Only Helpers =====

export const getTeacherOverviewData = async () => {
    const [statusRows, designationRows, assignmentRows] = await Promise.all([
        teachersCollection
            .aggregate([
                {
                    $group: {
                        _id: "$accountStatus",
                        count: { $sum: 1 },
                    },
                },
            ])
            .toArray(),
        teachersCollection
            .aggregate([
                {
                    $match: {
                        designation: { $type: "string", $ne: "" },
                    },
                },
                {
                    $group: {
                        _id: "$designation",
                        count: { $sum: 1 },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        designation: "$_id",
                        count: 1,
                    },
                },
                { $sort: { count: -1, designation: 1 } },
                { $limit: 30 },
            ])
            .toArray(),
        teachersCollection
            .aggregate([
                {
                    $project: {
                        assignmentCount: {
                            $size: {
                                $ifNull: ["$assignedAssignments", []],
                            },
                        },
                        assignedAssignments: {
                            $ifNull: ["$assignedAssignments", []],
                        },
                    },
                },
                { $unwind: "$assignedAssignments" },
                {
                    $group: {
                        _id: "$assignedAssignments.classId",
                        teachers: { $addToSet: "$_id" },
                        totalAssignments: { $sum: 1 },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        classId: "$_id",
                        teacherCount: { $size: "$teachers" },
                        totalAssignments: 1,
                    },
                },
                { $sort: { classId: 1 } },
            ])
            .toArray(),
    ]);

    const totalTeachers = await teachersCollection.countDocuments({});
    const statusMap = new Map(
        statusRows.map((row) => [row._id || "UNKNOWN", row.count])
    );

    const withoutAssignments = await teachersCollection.countDocuments({
        $or: [
            { assignedAssignments: { $exists: false } },
            { assignedAssignments: { $size: 0 } },
        ],
    });

    return {
        totalTeachers,
        activeTeachers: statusMap.get("ACTIVE") || 0,
        inactiveTeachers: statusMap.get("INACTIVE") || 0,
        designationDistribution: designationRows,
        assignmentSummary: {
            classAssignments: assignmentRows,
            teachersWithoutAssignments: withoutAssignments,
        },
    };
};

export const searchTeachersForAI = async (query, limit = 8) => {
    const cleanQuery = String(query || "").trim();

    if (!cleanQuery) return [];

    const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = { $regex: escaped, $options: "i" };

    return await teachersCollection
        .find(
            {
                $or: [
                    { name: regex },
                    { teacherId: regex },
                    { designation: regex },
                ],
            },
            {
                projection: {
                    _id: 0,
                    teacherId: 1,
                    name: 1,
                    designation: 1,
                    accountStatus: 1,
                },
            }
        )
        .sort({ name: 1, teacherId: 1 })
        .limit(limit)
        .toArray();
};
