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

import {
    getClassById,
    getSectionById,
    getSubjectById,
    getClassSubjects,
} from "../academics/academic.model.js";
import { updateUserById } from "../users/user.model.js";

const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract"];

// Normalize legacy assignment arrays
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

// Validate new Class + Section + Subject assignments
const validateAssignedAssignments = async (value) => {
    if (!Array.isArray(value)) {
        throw new Error("assignedAssignments must be an array.");
    }

    const normalized = [];
    const usedCombinations = new Set();

    for (const assignment of value) {
        if (!assignment || typeof assignment !== "object" || Array.isArray(assignment)) {
            throw new Error("Invalid teacher assignment.");
        }

        const { classId, sectionId, subjectIds } = assignment;

        if (
            typeof classId !== "string" ||
            !classId.trim() ||
            typeof sectionId !== "string" ||
            !sectionId.trim() ||
            !Array.isArray(subjectIds) ||
            subjectIds.length === 0
        ) {
            throw new Error(
                "Each assignment requires classId, sectionId and at least one subject."
            );
        }

        const cleanClassId = classId.trim();
        const cleanSectionId = sectionId.trim();

        const combinationKey = `${cleanClassId}_${cleanSectionId}`;

        if (usedCombinations.has(combinationKey)) {
            throw new Error(
                "Duplicate Class and Section assignment found."
            );
        }

        usedCombinations.add(combinationKey);

        const cleanSubjectIds = [];

        for (const subjectId of subjectIds) {
            if (typeof subjectId !== "string" || !subjectId.trim()) {
                throw new Error("Invalid subject ID.");
            }

            const cleanSubjectId = subjectId.trim();

            if (!cleanSubjectIds.includes(cleanSubjectId)) {
                cleanSubjectIds.push(cleanSubjectId);
            }
        }

        if (cleanSubjectIds.length === 0) {
            throw new Error("At least one subject is required.");
        }

        // Verify active class
        const classData = await getClassById(cleanClassId);

        if (!classData || classData.status !== "ACTIVE") {
            throw new Error(`Invalid or inactive class: ${cleanClassId}`);
        }

        // Verify section
        const sectionData = await getSectionById(cleanSectionId);

        if (
            !sectionData ||
            sectionData.status !== "ACTIVE" ||
            sectionData.classId !== cleanClassId
        ) {
            throw new Error(
                `Section ${cleanSectionId} does not belong to class ${cleanClassId}.`
            );
        }

        // Verify all subjects are active
        const subjectResults = await Promise.all(
            cleanSubjectIds.map((id) => getSubjectById(id))
        );

        for (let i = 0; i < subjectResults.length; i++) {
            const subject = subjectResults[i];

            if (!subject || subject.status !== "ACTIVE") {
                throw new Error(
                    `Invalid or inactive subject: ${cleanSubjectIds[i]}`
                );
            }
        }

        // Verify subjects are assigned to this class
        const classSubjects = await getClassSubjects(
            cleanClassId,
            "ACTIVE"
        );

        const availableSubjectIds = new Set(
            classSubjects.map((item) => item.subjectId)
        );

        for (const subjectId of cleanSubjectIds) {
            if (!availableSubjectIds.has(subjectId)) {
                throw new Error(
                    `Subject ${subjectId} is not assigned to class ${cleanClassId}.`
                );
            }
        }

        normalized.push({
            classId: cleanClassId,
            sectionId: cleanSectionId,
            subjectIds: cleanSubjectIds,
        });
    }

    return normalized;
};

// Validate employment type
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
        assignedAssignments,
        temporaryPassword,
    } = teacherData || {};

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

    if (!["Male", "Female", "Other"].includes(gender)) {
        throw new Error("Invalid gender.");
    }

    if (temporaryPassword.length < 8) {
        throw new Error(
            "Temporary password must be at least 8 characters."
        );
    }

    const birthDate = new Date(dateOfBirth);
    const joining = new Date(joiningDate);

    if (Number.isNaN(birthDate.getTime())) {
        throw new Error("Invalid date of birth.");
    }

    if (Number.isNaN(joining.getTime())) {
        throw new Error("Invalid joining date.");
    }

    if (birthDate >= joining) {
        throw new Error(
            "Date of birth must be before joining date."
        );
    }

    // Validate professional information before creating account
    const employmentTypeValue =
        validateEmploymentType(employmentType) ?? "";

    const assignedSubjectsValue =
        normalizeAssignedArray("assignedSubjects", assignedSubjects) ?? [];

    const assignedClassesValue =
        normalizeAssignedArray("assignedClasses", assignedClasses) ?? [];

    const assignedSectionsValue =
        normalizeAssignedArray("assignedSections", assignedSections) ?? [];

    const assignedAssignmentsValue =
        assignedAssignments === undefined
            ? []
            : await validateAssignedAssignments(assignedAssignments);

    // Generate Teacher ID and Login Email
    const { teacherId, loginEmail } =
        await generateTeacherCredentials();

    // Create Better Auth User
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
        throw new Error(
            "Teacher login account could not be created."
        );
    }

    try {
        const teacher = await createTeacher({
            userId: createdUser.id,
            teacherId,
            name: name.trim(),
            dateOfBirth: birthDate,
            gender,
            bloodGroup:
                typeof bloodGroup === "string" ? bloodGroup.trim() : "",
            phone: phone.trim(),
            address: address.trim(),
            image: typeof image === "string" ? image.trim() : "",
            qualification: qualification.trim(),
            designation: designation.trim(),
            joiningDate: joining,
            employmentType: employmentTypeValue,

            // Legacy fields retained temporarily
            assignedSubjects: assignedSubjectsValue,
            assignedClasses: assignedClassesValue,
            assignedSections: assignedSectionsValue,

            // New assignment structure
            assignedAssignments: assignedAssignmentsValue,

            accountStatus: "ACTIVE",
        });

        return {
            teacher,
            loginEmail,
            teacherId,
        };
    } catch (error) {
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

// Get Teachers Page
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

    const accountStatus = String(
        query.accountStatus || ""
    ).trim();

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

// Get Teacher Details (Admin)
export const getAdminTeacherDetails = async (teacherId) => {
    const teacher = await getTeacherById(teacherId);

    if (!teacher) {
        return null;
    }

    const loginEmail = await getLoginEmailByUserId(
        teacher.userId
    );

    return {
        ...teacher,
        loginEmail,
    };
};

// Update Teacher (Admin)
export const updateTeacherByAdmin = async (
    teacherId,
    patchData = {}
) => {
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

        // Legacy fields
        "assignedSubjects",
        "assignedClasses",
        "assignedSections",

        // New field
        "assignedAssignments",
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
        throw new Error(
            "Date of birth must be before joining date."
        );
    }

    const employmentTypeValue = validateEmploymentType(
        patchData.employmentType
    );

    if (employmentTypeValue !== undefined) {
        updateData.employmentType = employmentTypeValue;
    }

    // Legacy assignment fields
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

    // New assignment structure
    if (patchData.assignedAssignments !== undefined) {
        updateData.assignedAssignments =
            await validateAssignedAssignments(
                patchData.assignedAssignments
            );
    }

    if (Object.keys(updateData).length === 0) {
        throw new Error(
            "No valid teacher information provided."
        );
    }

    return await updateTeacherByTeacherId(
        teacherId,
        updateData
    );
};

// Update Teacher Account Status (Admin)
export const updateTeacherStatus = async (
    teacherId,
    statusData = {}
) => {
    const teacher = await getTeacherById(teacherId);

    if (!teacher) {
        return null;
    }

    const { accountStatus } = statusData || {};

    if (!["ACTIVE", "INACTIVE"].includes(accountStatus)) {
        throw new Error("Invalid account status.");
    }

    await setUserBanned(
        teacher.userId,
        accountStatus === "INACTIVE"
    );

    return await updateTeacherByTeacherId(
        teacherId,
        { accountStatus }
    );
};

// Get My Teacher Profile
export const getMyTeacherProfile = async (userId) => {
    const teacher = await getTeacherByUserId(userId);

    if (!teacher) {
        throw new Error("Teacher profile not found.");
    }

    return teacher;
};

// Update My Teacher Profile (Teacher self-service personal information)
export const updateMyTeacherProfile = async (userId, patchData = {}) => {
    const teacher = await getTeacherByUserId(userId);

    if (!teacher) {
        throw new Error("Teacher profile not found.");
    }

    const allowedFields = new Set([
        "name",
        "phone",
        "gender",
        "dateOfBirth",
        "address",
        "bloodGroup",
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

    const updateData = {};

    const applyStringField = (field, { required = false } = {}) => {
        if (patchData[field] === undefined) return;

        if (typeof patchData[field] !== "string") {
            throw new Error(`${field} must be a string.`);
        }

        const value = patchData[field].trim();

        if (required && !value) {
            throw new Error(`${field} is required.`);
        }

        updateData[field] = value;
    };

    applyStringField("name", { required: true });
    applyStringField("phone", { required: true });
    applyStringField("address", { required: true });
    applyStringField("bloodGroup");

    if (patchData.gender !== undefined) {
        if (!["Male", "Female", "Other"].includes(patchData.gender)) {
            throw new Error("Invalid gender.");
        }

        updateData.gender = patchData.gender;
    }

    if (patchData.dateOfBirth !== undefined) {
        if (typeof patchData.dateOfBirth !== "string") {
            throw new Error("dateOfBirth must be a string.");
        }

        const birthDate = new Date(patchData.dateOfBirth);

        if (Number.isNaN(birthDate.getTime())) {
            throw new Error("Invalid date of birth.");
        }

        updateData.dateOfBirth = birthDate;
    }

    const effectiveBirthDate =
        updateData.dateOfBirth ??
        (teacher.dateOfBirth ? new Date(teacher.dateOfBirth) : null);

    const joiningDate = teacher.joiningDate
        ? new Date(teacher.joiningDate)
        : null;

    if (
        effectiveBirthDate &&
        joiningDate &&
        effectiveBirthDate >= joiningDate
    ) {
        throw new Error("Date of birth must be before joining date.");
    }

    if (Object.keys(updateData).length === 0) {
        throw new Error("No valid teacher information provided.");
    }

    const updatedTeacher = await updateTeacherByTeacherId(
        teacher.teacherId,
        updateData
    );

    // Keep the Better Auth user document in sync with editable account info.
    const userUpdate = {};

    if (updateData.name !== undefined) userUpdate.name = updateData.name;
    if (updateData.phone !== undefined) userUpdate.phone = updateData.phone;
    if (updateData.gender !== undefined) userUpdate.gender = updateData.gender;
    if (updateData.dateOfBirth !== undefined) {
        userUpdate.dateOfBirth = updateData.dateOfBirth;
    }
    if (updateData.address !== undefined) userUpdate.address = updateData.address;

    if (Object.keys(userUpdate).length > 0) {
        await updateUserById(userId, userUpdate);
    }

    return updatedTeacher;
};