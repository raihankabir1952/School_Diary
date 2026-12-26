
import { auth } from "../../config/auth.js";
import {
    createParentStudentIndexes,
    deleteLink,
    findLink,
    generateParentCredentials,
    getLinksByParentUserId,
    getLinkedStudentsByParentUserId,
    getParentsPage,
    getStudentForParent,
    getUserForRelationship,
    insertLink,
    isParentUser,
} from "./parent.model.js";

// Helper: build an error carrying an HTTP status
const fail = (message, status) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// Create indexes on server startup (called from index.js)
export const ensureParentStudentIndexes = async () => {
    await createParentStudentIndexes();
};

// Admin: Get Parent accounts page (with search + pagination)
export const getAdminParentsPage = async (query = {}) => {
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 20);

    if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        throw fail("Invalid pagination parameters.", 400);
    }

    return await getParentsPage({
        search: String(query.search || "").trim(),
        page,
        limit,
    });
};

// Admin: Create a Parent login account (Better Auth user with PARENT role)
export const registerParent = async (parentData) => {
    const { name, temporaryPassword } = parentData || {};

    if (typeof name !== "string" || !name.trim()) {
        throw fail("Name is required.", 400);
    }

    if (
        typeof temporaryPassword !== "string" ||
        temporaryPassword.length < 8
    ) {
        throw fail("Temporary password must be at least 8 characters.", 400);
    }

    const { loginEmail } = await generateParentCredentials();

    const newUser = await auth.api.createUser({
        body: {
            name: name.trim(),
            email: loginEmail,
            password: temporaryPassword,
            role: "user",
            data: {
                userRole: "PARENT",
            },
        },
    });

    const createdUser = newUser?.user;

    if (!createdUser?.id) {
        throw fail("Parent login account could not be created.", 400);
    }

    return {
        name: name.trim(),
        loginEmail,
        userId: createdUser.id,
    };
};

// Admin: Relationship details for one Parent (parent info + linked students)
export const getParentRelationshipDetails = async (parentUserId) => {
    const parent = await getUserForRelationship(parentUserId);

    if (!parent) {
        throw fail("Parent account not found.", 404);
    }

    if (parent.userRole !== "PARENT") {
        throw fail("The selected account is not a Parent account.", 400);
    }

    const linkedStudents = await getLinkedStudentsByParentUserId(parentUserId);

    return {
        parent: {
            parentUserId: parent._id.toString(),
            name: parent.name || "",
            email: parent.email || "",
            image: parent.image || "",
            createdAt: parent.createdAt || null,
        },
        linkedStudents,
    };
};

// Admin: Link a Student to a Parent
export const linkStudentToParent = async (
    { parentUserId, studentId },
    adminUserId
) => {
    if (
        typeof parentUserId !== "string" ||
        !parentUserId.trim() ||
        typeof studentId !== "string" ||
        !studentId.trim()
    ) {
        throw fail("Parent and student are required.", 400);
    }

    const trimmedParentUserId = parentUserId.trim();
    const trimmedStudentId = studentId.trim();

    // The selected account must exist and really be a PARENT
    const isParent = await isParentUser(trimmedParentUserId);

    if (!isParent) {
        throw fail(
            "The selected account does not exist or is not a Parent account.",
            400
        );
    }

    // The selected student must exist
    const student = await getStudentForParent(trimmedStudentId);

    if (!student) {
        throw fail("Student not found.", 404);
    }

    // Prevent duplicate links
    const existingLink = await findLink(trimmedParentUserId, trimmedStudentId);

    if (existingLink) {
        throw fail("This student is already linked to the parent.", 409);
    }

    try {
        await insertLink(trimmedParentUserId, trimmedStudentId, adminUserId);
    } catch (error) {
        // Unique index race: another request created the same link
        if (error?.code === 11000) {
            throw fail("This student is already linked to the parent.", 409);
        }

        throw error;
    }

    const linkedStudents = await getLinkedStudentsByParentUserId(
        trimmedParentUserId
    );

    return {
        parentUserId: trimmedParentUserId,
        studentId: trimmedStudentId,
        linkedStudents,
    };
};

// Admin: Unlink a Student from a Parent (accounts are never deleted)
export const unlinkStudentFromParent = async (parentUserId, studentId) => {
    if (
        typeof parentUserId !== "string" ||
        !parentUserId.trim() ||
        typeof studentId !== "string" ||
        !studentId.trim()
    ) {
        throw fail("Parent and student are required.", 400);
    }

    const removed = await deleteLink(parentUserId.trim(), studentId.trim());

    if (!removed) {
        throw fail("Link not found between this parent and student.", 404);
    }

    const linkedStudents = await getLinkedStudentsByParentUserId(
        parentUserId.trim()
    );

    return {
        parentUserId: parentUserId.trim(),
        studentId: studentId.trim(),
        linkedStudents,
    };
};

// Parent: Get my linked children (identity comes from the session only)
export const getMyChildren = async (parentUserId) => {
    return await getLinkedStudentsByParentUserId(parentUserId);
};

// Parent: Get one linked child's permitted profile.
// Rejects when the student is not linked to this parent.
export const getMyChild = async (parentUserId, studentId) => {
    if (typeof studentId !== "string" || !studentId.trim()) {
        throw fail("Student ID is required.", 400);
    }

    const trimmedStudentId = studentId.trim();

    const link = await findLink(parentUserId, trimmedStudentId);

    if (!link) {
        throw fail("You do not have access to this student.", 403);
    }

    const student = await getStudentForParent(trimmedStudentId);

    if (!student) {
        throw fail("Student not found.", 404);
    }

    return student;
};

// Shared guard used by other Parent features (e.g. leave applications).
// Throws 403 when the student is not linked to the authenticated parent.
export const assertParentCanAccessStudent = async (
    parentUserId,
    studentId
) => {
    if (typeof studentId !== "string" || !studentId.trim()) {
        throw fail("Student ID is required.", 400);
    }

    const link = await findLink(parentUserId, studentId.trim());

    if (!link) {
        throw fail("You do not have access to this student.", 403);
    }

    return link;
};

// Parent: list my relationship records (used for account verification)
export const getMyLinks = async (parentUserId) => {
    return await getLinksByParentUserId(parentUserId);
};
