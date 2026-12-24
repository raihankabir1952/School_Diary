
import { auth } from "../../config/auth.js";
import {
    createStudent,
    generateStudentCredentials,
    getStudentByUserId,
    updateStudentByUserId,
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
                body: { userId: createdUser.id },
            });
        } catch (cleanupError) {
            console.error(
                "Student account cleanup failed:",
                cleanupError.message
            );
        }

        throw error;
    }
};

// Get My Student Profile
export const getMyStudentProfile = async (userId) => {
    const student = await getStudentByUserId(userId);

    if (!student) {
        throw new Error("Student profile not found.");
    }

    return student;
};

// Update My Student Profile
export const updateMyStudentProfile = async (userId, profileData) => {
    const updateData = {};

    // Blood Group
    if (profileData.bloodGroup !== undefined) {
        if (typeof profileData.bloodGroup !== "string") {
            throw new Error("Invalid blood group.");
        }

        updateData.bloodGroup = profileData.bloodGroup.trim();
    }

    // Phone Number
    if (profileData.phone !== undefined) {
        if (typeof profileData.phone !== "string") {
            throw new Error("Invalid phone number.");
        }

        updateData.phone = profileData.phone.trim();
    }

    // Address
    if (profileData.address !== undefined) {
        if (
            typeof profileData.address !== "string" ||
            !profileData.address.trim()
        ) {
            throw new Error("Address is required.");
        }

        updateData.address = profileData.address.trim();
    }

    // Guardian Information
    if (
        profileData.guardian !== undefined &&
        (
            !profileData.guardian ||
            typeof profileData.guardian !== "object" ||
            Array.isArray(profileData.guardian)
        )
    ) {
        throw new Error("Invalid guardian information.");
    }

    if (profileData.guardian) {
        const { name, relationship, phone, address } = profileData.guardian;

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                throw new Error("Guardian name is required.");
            }

            updateData["guardian.name"] = name.trim();
        }

        if (relationship !== undefined) {
            if (typeof relationship !== "string" || !relationship.trim()) {
                throw new Error("Guardian relationship is required.");
            }

            updateData["guardian.relationship"] = relationship.trim();
        }

        if (phone !== undefined) {
            if (typeof phone !== "string" || !phone.trim()) {
                throw new Error("Guardian phone is required.");
            }

            updateData["guardian.phone"] = phone.trim();
        }

        if (address !== undefined) {
            if (typeof address !== "string") {
                throw new Error("Invalid guardian address.");
            }

            updateData["guardian.address"] = address.trim();
        }
    }

    if (Object.keys(updateData).length === 0) {
        throw new Error("No valid profile information provided.");
    }

    const updatedStudent = await updateStudentByUserId(
        userId,
        updateData
    );

    if (!updatedStudent) {
        throw new Error("Student profile not found.");
    }

    return updatedStudent;
};
