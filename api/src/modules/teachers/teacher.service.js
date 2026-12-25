
import { auth } from "../../config/auth.js";
import {
    createTeacher,
    generateTeacherCredentials,
    getTeacherById,
    getTeacherByUserId,
    getTeachersPage,
    getLoginEmailByUserId,
    setUserBanned,
    updateTeacherByTeacherId,
} from "./teacher.model.js";

const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract"];

// Normalize an assigned subjects/classes/sections value into a clean
// de-duplicated string array. Returns undefined when not provided.
const normalizeAssignedArray = (field, value) => {
    if (value === undefined) return undefined;

    if (!Array.isArray(value)) {
        throw new Error(`${field} must be an array.`);
    }

    const normalized = [];

    for (const entry of value) {
        if (typeof entry !== "string") {
            throw new Error(`${field} must contain only text values.`);
        }

        const trimmed = entry.trim();

        if (trimmed && !normalized.includes(trimmed)) {
            normalized.push(trimmed);
        }
    }

    return normalized;
};

// Validate an employment type value (empty means not provided)
const validateEmploymentType = (value) => {
    if (value === undefined) return undefined;

    if (typeof value !== "string") {
        throw new Error("employmentType must be a string.");
    }

    const trimmed = value.trim();

    if (trimmed && !EMPLOYMENT_TYPES.includes(trimmed)) {
        throw new Error("Invalid employment type.");
    }

    return trimmed;
};

// Register New Teacher
export const registerTeacher = async (teacherData) => {
    const {
        name,
        dateOfBirth,
        gender,
        bloodGroup,
        phone,
        address,
        image,
        qualification,
        designation,
        joiningDate,
        employmentType,
        assignedSubjects,
        assignedClasses,
        assignedSections,
        temporaryPassword,
    } = teacherData || {};

    // Required Fields
    const requiredFields = {
        name,
        dateOfBirth,
        gender,
        phone,
        address,
        qualification,
        designation,
        joiningDate,
        temporaryPassword,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
        if (typeof value !== "string" || !value.trim()) {
            throw new Error(`${field} is required.`);
        }
    }

    // Validate Gender
    if (!["Male", "Female", "Other"].includes(gender)) {
        throw new Error("Invalid gender.");
    }

    // Validate Password
    if (temporaryPassword.length < 8) {
        throw new Error("Temporary password must be at least 8 characters.");
    }

    // Validate Dates
    const birthDate = new Date(dateOfBirth);
    const joining = new Date(joiningDate);

    if (Number.isNaN(birthDate.getTime())) {
        throw new Error("Invalid date of birth.");
    }

    if (Number.isNaN(joining.getTime())) {
        throw new Error("Invalid joining date.");
    }

    if (birthDate >= joining) {
        throw new Error("Date of birth must be before joining date.");
    }

    // Validate Professional Information (before generating IDs or
    // creating the login account, so invalid data leaves no records)
    const employmentTypeValue = validateEmploymentType(employmentType) ?? "";

    const assignedSubjectsValue =
        normalizeAssignedArray("assignedSubjects", assignedSubjects) ?? [];
    const assignedClassesValue =
        normalizeAssignedArray("assignedClasses", assignedClasses) ?? [];
    const assignedSectionsValue =
        normalizeAssignedArray("assignedSections", assignedSections) ?? [];

    // Generate Teacher ID and Login Email
    const { teacherId, loginEmail } = await generateTeacherCredentials();

    // Create Better Auth User (same mechanism as student registration:
    // built-in role stays "user", custom userRole is "TEACHER")
    const newUser = await auth.api.createUser({
        body: {
            name: name.trim(),
            email: loginEmail,
            password: temporaryPassword,
            role: "user",
            data: {
                userRole: "TEACHER",
            },
        },
    });

    const createdUser = newUser?.user;

    if (!createdUser?.id) {
        throw new Error("Teacher login account could not be created.");
    }

    // Create Teacher Profile
    try {
        const teacher = await createTeacher({
            userId: createdUser.id,
            teacherId,
            name: name.trim(),
            dateOfBirth: birthDate,
            gender,
            bloodGroup: typeof bloodGroup === "string" ? bloodGroup.trim() : "",
            phone: phone.trim(),
            address: address.trim(),
            image: typeof image === "string" ? image.trim() : "",
            qualification: qualification.trim(),
            designation: designation.trim(),
            joiningDate: joining,
            employmentType: employmentTypeValue,
            assignedSubjects: assignedSubjectsValue,
            assignedClasses: assignedClassesValue,
            assignedSections: assignedSectionsValue,
            accountStatus: "ACTIVE",
        });

        return {
            teacher,
            loginEmail,
            teacherId,
        };
    } catch (error) {
        // Remove the newly created account if profile creation fails
        try {
            await auth.api.removeUser({
                body: { userId: createdUser.id },
            });
        } catch (cleanupError) {
            console.error(
                "Teacher account cleanup failed:",
                cleanupError.message
            );
        }

        throw error;
    }
};

// Get Teachers Page (Admin All Teachers list)
export const getAdminTeachersPage = async (query = {}) => {
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 20);

    if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        throw new Error("Invalid pagination parameters.");
    }

    const accountStatus = String(query.accountStatus || "").trim();

    if (
        accountStatus &&
        !["ACTIVE", "INACTIVE"].includes(accountStatus)
    ) {
        throw new Error("Invalid account status.");
    }

    return await getTeachersPage({
        search: String(query.search || "").trim(),
        designation: String(query.designation || "").trim(),
        className: String(query.className || "").trim(),
        sectionName: String(query.sectionName || "").trim(),
        accountStatus,
        page,
        limit,
    });
};

// Get Teacher Details (Admin) — full profile + login email
// Returns null when the teacher does not exist.
export const getAdminTeacherDetails = async (teacherId) => {
    const teacher = await getTeacherById(teacherId);

    if (!teacher) {
        return null;
    }

    const loginEmail = await getLoginEmailByUserId(teacher.userId);

    return {
        ...teacher,
        loginEmail,
    };
};

// Update Teacher (Admin edit)
// Updates the MongoDB teacher document only — never the Better Auth
// user, login email, password, or userRole. Account status is managed
// through updateTeacherStatus, not this function. Fields not provided
// are preserved. Returns null when the teacher does not exist.
export const updateTeacherByAdmin = async (teacherId, patchData = {}) => {
    const allowedFields = new Set([
        "name",
        "dateOfBirth",
        "gender",
        "bloodGroup",
        "phone",
        "address",
        "image",
        "qualification",
        "designation",
        "joiningDate",
        "employmentType",
        "assignedSubjects",
        "assignedClasses",
        "assignedSections",
    ]);

    const providedFields = Object.keys(patchData || {});

    if (providedFields.length === 0) {
        throw new Error("No teacher information provided.");
    }

    for (const field of providedFields) {
        if (!allowedFields.has(field)) {
            throw new Error(`${field} cannot be updated.`);
        }
    }

    const teacher = await getTeacherById(teacherId);

    if (!teacher) {
        return null;
    }

    const updateData = {};

    const applyStringField = (
        field,
        { required = false, target = field } = {}
    ) => {
        if (patchData[field] === undefined) return;

        if (typeof patchData[field] !== "string") {
            throw new Error(`${field} must be a string.`);
        }

        const value = patchData[field].trim();

        if (required && !value) {
            throw new Error(`${field} is required.`);
        }

        updateData[target] = value;
    };

    // Personal Information
    applyStringField("name", { required: true });
    applyStringField("bloodGroup");
    applyStringField("phone", { required: true });
    applyStringField("image");
    applyStringField("address", { required: true });

    let effectiveBirthDate = teacher.dateOfBirth
        ? new Date(teacher.dateOfBirth)
        : null;
    let effectiveJoiningDate = teacher.joiningDate
        ? new Date(teacher.joiningDate)
        : null;

    if (patchData.dateOfBirth !== undefined) {
        if (typeof patchData.dateOfBirth !== "string") {
            throw new Error("dateOfBirth must be a string.");
        }

        effectiveBirthDate = new Date(patchData.dateOfBirth);

        if (Number.isNaN(effectiveBirthDate.getTime())) {
            throw new Error("Invalid date of birth.");
        }

        updateData.dateOfBirth = effectiveBirthDate;
    }

    if (patchData.gender !== undefined) {
        if (!["Male", "Female", "Other"].includes(patchData.gender)) {
            throw new Error("Invalid gender.");
        }

        updateData.gender = patchData.gender;
    }

    // Professional Information
    applyStringField("qualification", { required: true });
    applyStringField("designation", { required: true });

    if (patchData.joiningDate !== undefined) {
        if (typeof patchData.joiningDate !== "string") {
            throw new Error("joiningDate must be a string.");
        }

        effectiveJoiningDate = new Date(patchData.joiningDate);

        if (Number.isNaN(effectiveJoiningDate.getTime())) {
            throw new Error("Invalid joining date.");
        }

        updateData.joiningDate = effectiveJoiningDate;
    }

    if (
        effectiveBirthDate &&
        effectiveJoiningDate &&
        effectiveBirthDate >= effectiveJoiningDate
    ) {
        throw new Error("Date of birth must be before joining date.");
    }

    const employmentTypeValue = validateEmploymentType(
        patchData.employmentType
    );

    if (employmentTypeValue !== undefined) {
        updateData.employmentType = employmentTypeValue;
    }

    const assignedSubjectsValue = normalizeAssignedArray(
        "assignedSubjects",
        patchData.assignedSubjects
    );

    if (assignedSubjectsValue !== undefined) {
        updateData.assignedSubjects = assignedSubjectsValue;
    }

    const assignedClassesValue = normalizeAssignedArray(
        "assignedClasses",
        patchData.assignedClasses
    );

    if (assignedClassesValue !== undefined) {
        updateData.assignedClasses = assignedClassesValue;
    }

    const assignedSectionsValue = normalizeAssignedArray(
        "assignedSections",
        patchData.assignedSections
    );

    if (assignedSectionsValue !== undefined) {
        updateData.assignedSections = assignedSectionsValue;
    }

    if (Object.keys(updateData).length === 0) {
        throw new Error("No valid teacher information provided.");
    }

    return await updateTeacherByTeacherId(teacherId, updateData);
};

// Update Teacher Account Status (Admin)
// Keeps the profile accountStatus and the Better Auth banned state in
// sync: INACTIVE teachers are banned (cannot sign in), ACTIVE teachers
// are unbanned. The banned flag lives on the same Better Auth user
// document the adapter reads at sign-in; it is set directly because
// Better Auth's banUser/unbanUser admin endpoints require an admin
// session (auth.api calls without headers are rejected). The banned
// flag is written first; the profile status only after it succeeds.
// Returns null when the teacher does not exist.
export const updateTeacherStatus = async (teacherId, statusData = {}) => {
    const teacher = await getTeacherById(teacherId);

    if (!teacher) {
        return null;
    }

    const { accountStatus } = statusData || {};

    if (!["ACTIVE", "INACTIVE"].includes(accountStatus)) {
        throw new Error("Invalid account status.");
    }

    await setUserBanned(teacher.userId, accountStatus === "INACTIVE");

    return await updateTeacherByTeacherId(teacherId, { accountStatus });
};

// Get My Teacher Profile
// Identified only by the authenticated user's id — never by a
// client-supplied userId or teacherId.
export const getMyTeacherProfile = async (userId) => {
    const teacher = await getTeacherByUserId(userId);

    if (!teacher) {
        throw new Error("Teacher profile not found.");
    }

    return teacher;
};
