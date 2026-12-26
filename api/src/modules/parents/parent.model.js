
import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const parentStudentsCollection = db.collection("parent_students");
const usersCollection = db.collection("user");
const studentsCollection = db.collection("students");
const countersCollection = db.collection("counters");

// Generate Parent Login Email
export const generateParentCredentials = async () => {
    const result = await countersCollection.findOneAndUpdate(
        { _id: "parent" },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return {
        loginEmail: `parent${serial}@schooldiary.com`,
    };
};

// Relationship indexes:
// - unique compound index prevents duplicate Parent-Student links
// - studentId index supports "which parents are linked to this student"
//   (parentUserId lookups are covered by the compound index prefix)
export const createParentStudentIndexes = async () => {
    await parentStudentsCollection.createIndex(
        { parentUserId: 1, studentId: 1 },
        { unique: true }
    );
    await parentStudentsCollection.createIndex({ studentId: 1 });
};

// Get a user by ID with a safe projection (never exposes auth secrets)
export const getUserForRelationship = async (userId) => {
    if (typeof userId !== "string" || !ObjectId.isValid(userId)) {
        return null;
    }

    return await usersCollection.findOne(
        { _id: new ObjectId(userId) },
        {
            projection: {
                _id: 1,
                name: 1,
                email: 1,
                image: 1,
                userRole: 1,
                createdAt: 1,
            },
        }
    );
};

// Get Parent accounts page (Admin) — searches by name or email
export const getParentsPage = async ({ search = "", page = 1, limit = 20 }) => {
    const filter = { userRole: "PARENT" };

    const searchTerm = String(search || "").trim();

    if (searchTerm) {
        const escapedSearch = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.$or = [
            { name: { $regex: escapedSearch, $options: "i" } },
            { email: { $regex: escapedSearch, $options: "i" } },
        ];
    }

    const total = await usersCollection.countDocuments(filter);

    const parents = await usersCollection
        .find(filter, {
            projection: {
                _id: 1,
                name: 1,
                email: 1,
                image: 1,
                createdAt: 1,
            },
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray();

    // Linked children count per listed parent (one aggregation, no N+1)
    const counts = await parentStudentsCollection
        .aggregate([
            {
                $match: {
                    parentUserId: {
                        $in: parents.map((parent) => parent._id.toString()),
                    },
                },
            },
            { $group: { _id: "$parentUserId", count: { $sum: 1 } } },
        ])
        .toArray();

    const countMap = new Map(counts.map((entry) => [entry._id, entry.count]));

    return {
        parents: parents.map((parent) => ({
            parentUserId: parent._id.toString(),
            name: parent.name || "",
            email: parent.email || "",
            image: parent.image || "",
            createdAt: parent.createdAt || null,
            childrenCount: countMap.get(parent._id.toString()) || 0,
        })),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit) || 1,
        },
    };
};

// Get the relationship documents for one parent
export const getLinksByParentUserId = async (parentUserId) => {
    return await parentStudentsCollection
        .find({ parentUserId })
        .sort({ createdAt: 1 })
        .toArray();
};

// Get linked students for one parent (list fields only)
export const getLinkedStudentsByParentUserId = async (parentUserId) => {
    const links = await getLinksByParentUserId(parentUserId);

    if (links.length === 0) {
        return [];
    }

    const students = await studentsCollection
        .find(
            { studentId: { $in: links.map((link) => link.studentId) } },
            {
                projection: {
                    _id: 0,
                    studentId: 1,
                    name: 1,
                    image: 1,
                    className: 1,
                    sectionName: 1,
                    rollNumber: 1,
                    academicYear: 1,
                    accountStatus: 1,
                },
            }
        )
        .toArray();

    const linkMap = new Map(
        links.map((link) => [link.studentId, link.createdAt])
    );

    // Preserve link order and attach when the link was created
    return links
        .map((link) => {
            const student = students.find(
                (item) => item.studentId === link.studentId
            );

            if (!student) return null;

            return { ...student, linkedAt: linkMap.get(link.studentId) };
        })
        .filter(Boolean);
};

// Check whether a Parent is already linked to a Student
export const findLink = async (parentUserId, studentId) => {
    return await parentStudentsCollection.findOne({ parentUserId, studentId });
};

// Create a Parent-Student link (unique index guarantees no duplicates)
export const insertLink = async (parentUserId, studentId, adminUserId) => {
    const result = await parentStudentsCollection.insertOne({
        parentUserId,
        studentId,
        createdBy: adminUserId,
        createdAt: new Date(),
    });

    return await parentStudentsCollection.findOne({
        _id: result.insertedId,
    });
};

// Remove a Parent-Student link (never touches user or student documents)
export const deleteLink = async (parentUserId, studentId) => {
    const result = await parentStudentsCollection.deleteOne({
        parentUserId,
        studentId,
    });

    return result.deletedCount > 0;
};

// Get a Student's permitted profile fields by studentId
export const getStudentForParent = async (studentId) => {
    if (typeof studentId !== "string" || !studentId.trim()) {
        return null;
    }

    return await studentsCollection.findOne(
        { studentId: studentId.trim() },
        {
            projection: {
                _id: 0,
                studentId: 1,
                name: 1,
                image: 1,
                className: 1,
                sectionName: 1,
                rollNumber: 1,
                academicYear: 1,
                admissionDate: 1,
                accountStatus: 1,
            },
        }
    );
};

// Does the Parent user exist and really have the PARENT role?
export const isParentUser = async (userId) => {
    const user = await getUserForRelationship(userId);

    return Boolean(user && user.userRole === "PARENT");
};
