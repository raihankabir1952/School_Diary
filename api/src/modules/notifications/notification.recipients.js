import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

const usersCollection = () => getDB().collection("user");
const studentsCollection = () => getDB().collection("students");
const teachersCollection = () => getDB().collection("teachers");
const parentStudentsCollection = () => getDB().collection("parent_students");

const uniqueStrings = (values = []) => [
    ...new Set(
        values
            .filter((value) => typeof value === "string" && value.trim())
            .map((value) => value.trim())
    ),
];

const toUserQueryValues = (values = []) =>
    uniqueStrings(values).map((value) =>
        /^[0-9a-fA-F]{24}$/.test(value) ? new ObjectId(value) : value
    );

// Returns active Better Auth user IDs for a role.
// Students/Teachers are active when their profile accountStatus is ACTIVE.
// Parents/Admins/Coordinators are active user accounts that are not banned.
export const getActiveUserIdsByRole = async (role) => {
    const cleanRole = typeof role === "string" ? role.trim().toUpperCase() : "";

    if (!cleanRole) {
        return [];
    }

    if (cleanRole === "STUDENT") {
        const students = await studentsCollection()
            .find(
                {
                    accountStatus: "ACTIVE",
                    userId: { $type: "string", $ne: "" },
                },
                { projection: { _id: 0, userId: 1 } }
            )
            .toArray();

        return uniqueStrings(students.map((student) => student.userId));
    }

    if (cleanRole === "TEACHER") {
        const teachers = await teachersCollection()
            .find(
                {
                    accountStatus: "ACTIVE",
                    userId: { $type: "string", $ne: "" },
                },
                { projection: { _id: 0, userId: 1 } }
            )
            .toArray();

        return uniqueStrings(teachers.map((teacher) => teacher.userId));
    }

    const users = await usersCollection()
        .find(
            {
                userRole: cleanRole,
                banned: { $ne: true },
            },
            { projection: { _id: 1 } }
        )
        .toArray();

    return uniqueStrings(
        users.map((user) => (user?._id ? user._id.toString() : ""))
    );
};

export const getActiveUserIdsByRoles = async (roles = []) => {
    const cleanRoles = uniqueStrings(
        Array.isArray(roles) ? roles.map((role) => String(role).toUpperCase()) : []
    );

    if (cleanRoles.length === 0) {
        return [];
    }

    const groups = await Promise.all(
        cleanRoles.map((role) => getActiveUserIdsByRole(role))
    );

    return uniqueStrings(groups.flat());
};

// Filters candidate parent IDs to existing, active PARENT user accounts.
const getActiveParentUserIds = async (candidateIds = []) => {
    const queryValues = toUserQueryValues(candidateIds);

    if (queryValues.length === 0) {
        return [];
    }

    const users = await usersCollection()
        .find(
            {
                _id: { $in: queryValues },
                userRole: "PARENT",
                banned: { $ne: true },
            },
            { projection: { _id: 1 } }
        )
        .toArray();

    return uniqueStrings(
        users.map((user) => (user?._id ? user._id.toString() : ""))
    );
};

export const getParentUserIdsByStudentIds = async (studentIds = []) => {
    const ids = uniqueStrings(studentIds);

    if (ids.length === 0) {
        return [];
    }

    const links = await parentStudentsCollection()
        .find(
            { studentId: { $in: ids } },
            { projection: { _id: 0, parentUserId: 1 } }
        )
        .toArray();

    return await getActiveParentUserIds(
        links.map((link) => link.parentUserId)
    );
};

// Active students in a class/section plus their linked parents.
export const getStudentAndParentRecipientsByClassSection = async (
    classId,
    sectionId
) => {
    const cleanClassId = typeof classId === "string" ? classId.trim() : "";
    const cleanSectionId =
        typeof sectionId === "string" ? sectionId.trim() : "";

    if (!cleanClassId || !cleanSectionId) {
        return {
            studentIds: [],
            studentUserIds: [],
            parentUserIds: [],
        };
    }

    const students = await studentsCollection()
        .find(
            {
                classId: cleanClassId,
                sectionId: cleanSectionId,
                accountStatus: "ACTIVE",
            },
            {
                projection: {
                    _id: 0,
                    studentId: 1,
                    userId: 1,
                    name: 1,
                },
            }
        )
        .toArray();

    const studentIds = uniqueStrings(
        students.map((student) => student.studentId)
    );
    const studentUserIds = uniqueStrings(
        students.map((student) => student.userId)
    );
    const parentUserIds = await getParentUserIdsByStudentIds(studentIds);

    return {
        studentIds,
        studentUserIds,
        parentUserIds,
    };
};

// Per-student recipient mapping (student Better Auth user ID + linked parent
// Better Auth user IDs), deduplicated per student.
export const getStudentAndParentRecipientMap = async (studentIds = []) => {
    const ids = uniqueStrings(studentIds);
    const result = new Map();

    if (ids.length === 0) {
        return result;
    }

    const [students, links] = await Promise.all([
        studentsCollection()
            .find(
                { studentId: { $in: ids } },
                {
                    projection: {
                        _id: 0,
                        studentId: 1,
                        userId: 1,
                        name: 1,
                        accountStatus: 1,
                    },
                }
            )
            .toArray(),
        parentStudentsCollection()
            .find(
                { studentId: { $in: ids } },
                {
                    projection: {
                        _id: 0,
                        studentId: 1,
                        parentUserId: 1,
                    },
                }
            )
            .toArray(),
    ]);

    const activeParentIds = await getActiveParentUserIds(
        links.map((link) => link.parentUserId)
    );
    const activeParentSet = new Set(activeParentIds);

    const studentMap = new Map(
        students.map((student) => [student.studentId, student])
    );
    const parentsByStudent = new Map();

    for (const link of links) {
        if (!link?.studentId || !activeParentSet.has(link.parentUserId)) {
            continue;
        }

        if (!parentsByStudent.has(link.studentId)) {
            parentsByStudent.set(link.studentId, new Set());
        }

        parentsByStudent.get(link.studentId).add(link.parentUserId);
    }

    for (const studentId of ids) {
        const student = studentMap.get(studentId);
        const studentUserId =
            student?.accountStatus === "ACTIVE" &&
            typeof student?.userId === "string"
                ? student.userId.trim()
                : "";

        result.set(studentId, {
            studentId,
            studentName: student?.name || "",
            studentUserIds: studentUserId ? [studentUserId] : [],
            parentUserIds: [...(parentsByStudent.get(studentId) || [])],
        });
    }

    return result;
};

export const getStudentAndParentRecipients = async (studentId) => {
    const cleanStudentId = typeof studentId === "string" ? studentId.trim() : "";

    if (!cleanStudentId) {
        return {
            studentId: "",
            studentName: "",
            studentUserIds: [],
            parentUserIds: [],
        };
    }

    const recipientMap = await getStudentAndParentRecipientMap([
        cleanStudentId,
    ]);

    return (
        recipientMap.get(cleanStudentId) || {
            studentId: cleanStudentId,
            studentName: "",
            studentUserIds: [],
            parentUserIds: [],
        }
    );
};

// Published result recipients: students captured in the result summary (plus
// linked parents), falling back to active students of the class/section.
export const getExamResultRecipients = async ({
    summary,
    combination,
} = {}) => {
    const classId = combination?.classId || summary?.classId || "";
    const sectionId = combination?.sectionId || summary?.sectionId || "";
    const className = combination?.className || summary?.className || "";
    const sectionName = combination?.sectionName || summary?.sectionName || "";

    let studentIds = uniqueStrings(
        (Array.isArray(summary?.studentResults)
            ? summary.studentResults
            : []
        ).map((row) => row?.studentId)
    );

    if (studentIds.length === 0) {
        const or = [];

        if (classId && sectionId) {
            or.push({ classId, sectionId });
        }

        if (className && sectionName) {
            or.push({ className, sectionName });
        }

        if (or.length > 0) {
            const students = await studentsCollection()
                .find(
                    { accountStatus: "ACTIVE", $or: or },
                    { projection: { _id: 0, studentId: 1 } }
                )
                .toArray();

            studentIds = uniqueStrings(
                students.map((student) => student.studentId)
            );
        }
    }

    if (studentIds.length === 0) {
        return {
            studentIds: [],
            studentUserIds: [],
            parentUserIds: [],
        };
    }

    const recipientMap = await getStudentAndParentRecipientMap(studentIds);
    const studentUserIds = new Set();
    const parentUserIds = new Set();
    const participantStudentIds = [];

    for (const [studentId, entry] of recipientMap.entries()) {
        if (
            entry.studentUserIds.length === 0 &&
            entry.parentUserIds.length === 0
        ) {
            continue;
        }

        participantStudentIds.push(studentId);

        for (const userId of entry.studentUserIds) {
            studentUserIds.add(userId);
        }

        for (const userId of entry.parentUserIds) {
            parentUserIds.add(userId);
        }
    }

    return {
        studentIds: participantStudentIds,
        studentUserIds: [...studentUserIds],
        parentUserIds: [...parentUserIds],
    };
};
