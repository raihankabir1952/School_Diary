
import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const teachersCollection = db.collection("teachers");
const countersCollection = db.collection("counters");

// Generate Teacher ID and Login Email
// Uses the same atomic counter pattern as student registration. The
// counter is global (not per-year) because the login email format
// (teacher001@schooldiary.com) contains no year and must stay unique.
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

// Create Teacher
export const createTeacher = async (teacherData) => {
    const result = await teachersCollection.insertOne({
        ...teacherData,
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    return await teachersCollection.findOne({
        _id: result.insertedId,
    });
};

// Get Teachers Page (Admin All Teachers list)
// All provided filters work together (AND). Returns only the list
// fields, pagination metadata, and distinct designations already
// present in the data (used as filter options).
export const getTeachersPage = async ({
    search = "",
    designation = "",
    className = "",
    sectionName = "",
    accountStatus = "",
    page = 1,
    limit = 20,
}) => {
    const filter = {};

    const searchTerm = String(search || "").trim();

    if (searchTerm) {
        const escapedSearch = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.$or = [
            { teacherId: { $regex: escapedSearch, $options: "i" } },
            { name: { $regex: escapedSearch, $options: "i" } },
        ];
    }

    if (designation) filter.designation = designation;
    if (className) filter.assignedClasses = className;
    if (sectionName) filter.assignedSections = sectionName;
    if (accountStatus) filter.accountStatus = accountStatus;

    const total = await teachersCollection.countDocuments(filter);

    const teachers = await teachersCollection
        .find(filter, {
            projection: {
                _id: 0,
                teacherId: 1,
                name: 1,
                image: 1,
                designation: 1,
                phone: 1,
                assignedClasses: 1,
                assignedSubjects: 1,
                accountStatus: 1,
            },
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray();

    const [designations, classes, sections] = await Promise.all([
        teachersCollection.distinct("designation"),
        teachersCollection.distinct("assignedClasses"),
        teachersCollection.distinct("assignedSections"),
    ]);

    return {
        teachers,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit) || 1,
        },
        filters: {
            designations: designations.filter(Boolean).sort(),
            classes: classes.filter(Boolean).sort(),
            sections: sections.filter(Boolean).sort(),
        },
    };
};

// Get Teacher By ID
export const getTeacherById = async (teacherId) => {
    return await teachersCollection.findOne({ teacherId });
};

// Get Teacher By User ID
export const getTeacherByUserId = async (userId) => {
    return await teachersCollection.findOne({ userId });
};

// Get Login Email By User ID (from the Better Auth user document)
export const getLoginEmailByUserId = async (userId) => {
    if (!ObjectId.isValid(userId)) {
        return null;
    }

    const user = await db
        .collection("user")
        .findOne(
            { _id: new ObjectId(userId) },
            { projection: { email: 1, _id: 0 } }
        );

    return user?.email || null;
};

// Update Teacher By Teacher ID (Admin edit — teacher document only)
export const updateTeacherByTeacherId = async (teacherId, updateData) => {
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

// Set Better Auth Banned State (fallback sync for account status)
export const setUserBanned = async (userId, banned) => {
    if (!ObjectId.isValid(userId)) {
        throw new Error("Invalid user.");
    }

    await db.collection("user").updateOne(
        { _id: new ObjectId(userId) },
        {
            $set: {
                banned,
                banReason: banned ? "Account deactivated by admin" : null,
                banExpiresAt: null,
            },
        }
    );
};
