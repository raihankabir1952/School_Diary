
import { auth } from "../../config/auth.js";
import {
    createStudent,
    generateStudentCredentials,
} from "./student.model.js";

// Register New Student
export const registerStudent = async (studentData) => {
    const {
        name,
        dateOfBirth,
        gender,
        bloodGroup,
        image,
        phone,
        address,
        admissionDate,
        academicYear,
        className,
        sectionName,
        rollNumber,
        guardianName,
        guardianRelationship,
        guardianPhone,
        guardianAddress,
        temporaryPassword,
    } = studentData;

    // Required Fields
    const requiredFields = {
        name,
        dateOfBirth,
        gender,
        address,
        admissionDate,
        academicYear,
        className,
        sectionName,
        rollNumber,
        guardianName,
        guardianRelationship,
        guardianPhone,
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
    const admission = new Date(admissionDate);

    if (Number.isNaN(birthDate.getTime())) {
        throw new Error("Invalid date of birth.");
    }

    if (Number.isNaN(admission.getTime())) {
        throw new Error("Invalid admission date.");
    }

    if (birthDate >= admission) {
        throw new Error("Date of birth must be before admission date.");
    }

    // Validate Academic Year
    if (!/^\d{4}-\d{4}$/.test(academicYear)) {
        throw new Error("Academic year must be in YYYY-YYYY format.");
    }

    // Generate Student ID and Login Email
    const { studentId, loginEmail } =
        await generateStudentCredentials(academicYear);

    // Create Better Auth User
    const newUser = await auth.api.createUser({
        body: {
            name: name.trim(),
            email: loginEmail,
            password: temporaryPassword,
            role: "user",
            data: {
                userRole: "STUDENT",
            },
        },
    });

    const createdUser = newUser?.user;

    if (!createdUser?.id) {
        throw new Error("Student login account could not be created.");
    }

    // Create Student Profile
    try {
        const student = await createStudent({
            userId: createdUser.id,
            studentId,
            name: name.trim(),
            dateOfBirth: birthDate,
            gender,
            bloodGroup: bloodGroup || "",
            image: image || "",
            phone: phone || "",
            address: address.trim(),

            admissionDate: admission,
            academicYear,
            className: className.trim(),
            sectionName: sectionName.trim(),
            rollNumber: rollNumber.trim(),

            guardian: {
                name: guardianName.trim(),
                relationship: guardianRelationship.trim(),
                phone: guardianPhone.trim(),
                address: guardianAddress?.trim() || "",
            },

            accountStatus: "ACTIVE",
        });

        return {
            student,
            loginEmail,
            studentId,
        };
    } catch (error) {
        // Remove the newly created account if profile creation fails
        try {
            await auth.api.removeUser({
                body: { userId: newUser.id },
            });
        } catch (cleanupError) {
            console.error("Student account cleanup failed:", cleanupError.message);
        }

        throw error;
    }
};
