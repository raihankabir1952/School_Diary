
import { randomBytes, randomUUID } from "node:crypto";
import { auth } from "../../config/auth.js";
import { sortPaymentHistoryNewestFirst } from "../../utils/payment-history.js";

import {
    getClassById,
    getSectionById,
} from "../academics/academic.model.js";

import { notifyAdminPaymentSuccess } from "../notifications/notification.events.js";

import {
    createStudent,
    generateStudentCredentials,
    getStudentByUserId,
    getStudentPaymentByUserId,
    getStudentById,
    getStudentsPage,
    getLoginEmailByUserId,
    recordStudentPayment,
    updateStudentByStudentId,
    updateStudentByUserId,
} from "./student.model.js";

// Generate Unique Receipt Number
const generateReceiptNumber = () => {
    const year = new Date().getFullYear();
    const random = randomBytes(5).toString("hex").toUpperCase();

    return `SDR-${year}-${random}`;
};


// Register Student
export const registerStudent = async (
    studentData,
    adminUserId = null
) => {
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
        classId,
        sectionId,
        className,
        sectionName,
        rollNumber,
        guardianName,
        guardianRelationship,
        guardianPhone,
        guardianAddress,
        temporaryPassword,
        totalFee = 0,
        paidAmount = 0,
        paymentDate,
    } = studentData || {};

    if (
        !name?.trim() ||
        !dateOfBirth ||
        !gender ||
        !address?.trim() ||
        !admissionDate ||
        !academicYear ||
        !rollNumber?.trim() ||
        !guardianName?.trim() ||
        !guardianRelationship?.trim() ||
        !guardianPhone?.trim() ||
        !temporaryPassword
    ) {
        throw new Error("Please provide all required student information.");
    }

    if (!["Male", "Female", "Other"].includes(gender)) {
        throw new Error("Invalid gender.");
    }

    if (temporaryPassword.length < 8) {
        throw new Error("Password must be at least 8 characters long.");
    }

    const birthDate = new Date(dateOfBirth);
    const admissionDateValue = new Date(admissionDate);

    if (
        Number.isNaN(birthDate.getTime()) ||
        Number.isNaN(admissionDateValue.getTime())
    ) {
        throw new Error("Invalid student date information.");
    }

    if (birthDate >= admissionDateValue) {
        throw new Error("Date of birth must be before admission date.");
    }

    if (!/^\d{4}-\d{4}$/.test(academicYear)) {
        throw new Error("Academic year must be in YYYY-YYYY format.");
    }

    const selectedClass = await getClassById(classId);

    if (!selectedClass || selectedClass.status !== "ACTIVE") {
        throw new Error("Selected class is not active.");
    }

    const selectedSection = await getSectionById(sectionId);

    if (
        !selectedSection ||
        selectedSection.status !== "ACTIVE" ||
        selectedSection.classId !== selectedClass.classId
    ) {
        throw new Error("Invalid section for the selected class.");
    }

    const totalFeeAmount =
        Math.round(Number(totalFee) * 100) / 100;

    const paidAmountRounded =
        Math.round(Number(paidAmount) * 100) / 100;

    if (
        !Number.isFinite(totalFeeAmount) ||
        !Number.isFinite(paidAmountRounded) ||
        totalFeeAmount < 0 ||
        paidAmountRounded < 0 ||
        paidAmountRounded > totalFeeAmount
    ) {
        throw new Error("Invalid student payment information.");
    }

    let paymentDateValue = null;

    if (paidAmountRounded > 0) {
        if (!paymentDate) {
            throw new Error("Payment date is required.");
        }

        paymentDateValue = new Date(paymentDate);

        if (Number.isNaN(paymentDateValue.getTime())) {
            throw new Error("Invalid payment date.");
        }
    }

    const dueAmount =
        Math.round((totalFeeAmount - paidAmountRounded) * 100) / 100;

    let paymentStatus = "UNPAID";

    if (totalFeeAmount > 0 && paidAmountRounded === totalFeeAmount) {
        paymentStatus = "PAID";
    } else if (paidAmountRounded > 0) {
        paymentStatus = "PARTIAL";
    }

    const {
        loginEmail,
        studentId,
    } = await generateStudentCredentials(academicYear);

    let createdUserId = null;

    try {
        const user = await auth.api.createUser({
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

        createdUserId = user.user.id;

        // Initial Admission Payment Receipt
        const paymentId = randomUUID();
        const receiptNumber =
            paidAmountRounded > 0 ? generateReceiptNumber() : null;

        const createdAt = new Date();

        const receiptSnapshot = paidAmountRounded > 0
            ? {
                receiptNumber,
                student: {
                    studentId,
                    name: name.trim(),
                    className: selectedClass.name,
                    sectionName: selectedSection.name,
                    rollNumber: rollNumber.trim(),
                },
                payment: {
                    paymentDate: paymentDateValue,
                    paymentMethod: "CASH",
                    transactionId: paymentId,
                    feeType: "Admission Fee",
                    amount: paidAmountRounded,
                    previousPaid: 0,
                    currentPaid: paidAmountRounded,
                    currentDue: dueAmount,
                    paymentStatus,
                },
            }
            : null;

        const initialPaymentHistory = paidAmountRounded > 0
            ? [
                {
                    paymentId,
                    amount: paidAmountRounded,
                    paymentDate: paymentDateValue,
                    paymentMethod: "CASH",
                    feeType: "Admission Fee",
                    receiptNumber,
                    receiptSnapshot,
                    receivedBy: adminUserId,
                    createdAt,
                },
            ]
            : [];

        const student = await createStudent({
            userId: createdUserId,
            studentId,
            name: name.trim(),
            dateOfBirth: birthDate,
            gender,
            bloodGroup: bloodGroup?.trim() || "",
            image: image?.trim() || "",
            phone: phone?.trim() || "",
            address: address.trim(),
            admissionDate: admissionDateValue,
            academicYear,
            classId: selectedClass.classId,
            className: selectedClass.name,
            sectionId: selectedSection.sectionId,
            sectionName: selectedSection.name,
            rollNumber: rollNumber.trim(),
            guardian: {
                name: guardianName.trim(),
                relationship: guardianRelationship.trim(),
                phone: guardianPhone.trim(),
                address: guardianAddress?.trim() || "",
            },
            accountStatus: "ACTIVE",
            payment: {
                totalFee: totalFeeAmount,
                paidAmount: paidAmountRounded,
                dueAmount,
                paymentStatus,
                paymentDate: paymentDateValue,
            },
            paymentHistory: initialPaymentHistory,
        });

        return {
            student,
            loginEmail,
            studentId,
        };
    } catch (error) {
        if (createdUserId) {
            try {
                await auth.api.removeUser({
                    body: {
                        userId: createdUserId,
                    },
                });
            } catch (cleanupError) {
                console.error(
                    "Student account cleanup failed:",
                    cleanupError.message
                );
            }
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

    if (profileData.bloodGroup !== undefined) {
        if (typeof profileData.bloodGroup !== "string") {
            throw new Error("Invalid blood group.");
        }

        updateData.bloodGroup = profileData.bloodGroup.trim();
    }

    if (profileData.phone !== undefined) {
        if (typeof profileData.phone !== "string") {
            throw new Error("Invalid phone number.");
        }

        updateData.phone = profileData.phone.trim();
    }

    if (profileData.address !== undefined) {
        if (
            typeof profileData.address !== "string" ||
            !profileData.address.trim()
        ) {
            throw new Error("Address is required.");
        }

        updateData.address = profileData.address.trim();
    }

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

// Get My Student Payments
export const getMyStudentPayments = async (userId) => {
    const student = await getStudentPaymentByUserId(userId);

    if (!student) {
        throw new Error("Student profile not found.");
    }

    const payment = student.payment || {};

    return {
        totalFee: payment.totalFee ?? 0,
        paidAmount: payment.paidAmount ?? 0,
        dueAmount: payment.dueAmount ?? 0,
        paymentStatus: payment.paymentStatus ?? "UNPAID",
        paymentHistory: sortPaymentHistoryNewestFirst(student.paymentHistory),
    };
};

// Record Admin Payment Collection
export const recordAdminPayment = async (
    studentId,
    paymentData,
    adminUserId
) => {
    const student = await getStudentById(studentId);

    if (!student) {
        return null;
    }

    const {
        amount,
        paymentDate,
        paymentMethod = "CASH",
        feeType = "School Fee",
    } = paymentData || {};

    const existingPayment = student.payment || {};

    const totalFee =
        Math.round(Number(existingPayment.totalFee ?? 0) * 100) / 100;

    const previouslyPaid =
        Math.round(Number(existingPayment.paidAmount ?? 0) * 100) / 100;

    const remainingDue =
        Math.round((totalFee - previouslyPaid) * 100) / 100;

    if (typeof amount !== "number" || !Number.isFinite(amount)) {
        throw new Error("Payment amount must be a number greater than 0.");
    }

    const paymentAmount = Math.round(amount * 100) / 100;

    if (paymentAmount <= 0) {
        throw new Error("Payment amount must be greater than 0.");
    }

    if (paymentAmount > remainingDue) {
        throw new Error("Payment amount cannot exceed due amount.");
    }

    if (!paymentDate) {
        throw new Error("Payment date is required.");
    }

    const parsedPaymentDate = new Date(paymentDate);

    if (Number.isNaN(parsedPaymentDate.getTime())) {
        throw new Error("Invalid payment date.");
    }

    const newPaidAmount =
        Math.round((previouslyPaid + paymentAmount) * 100) / 100;

    const newDueAmount =
        Math.round((totalFee - newPaidAmount) * 100) / 100;

    let paymentStatus = "UNPAID";

    if (totalFee > 0 && newPaidAmount === totalFee) {
        paymentStatus = "PAID";
    } else if (newPaidAmount > 0 && newPaidAmount < totalFee) {
        paymentStatus = "PARTIAL";
    }

    const receiptNumber = generateReceiptNumber();
    const paymentId = randomUUID();

    const normalizedPaymentMethod =
        String(paymentMethod || "CASH").trim().toUpperCase();

    const receiptSnapshot = {
        receiptNumber,
        student: {
            studentId: student.studentId || "",
            name: student.name || "",
            className: student.className || "",
            sectionName: student.sectionName || "",
            rollNumber: student.rollNumber ?? "",
        },
        payment: {
            paymentDate: parsedPaymentDate,
            paymentMethod: normalizedPaymentMethod,
            transactionId: paymentId,
            feeType: String(feeType || "School Fee"),
            amount: paymentAmount,
            previousPaid: previouslyPaid,
            currentPaid: newPaidAmount,
            currentDue: newDueAmount,
            paymentStatus,
        },
    };

    const paymentEntry = {
        paymentId,
        amount: paymentAmount,
        paymentDate: parsedPaymentDate,
        paymentMethod: normalizedPaymentMethod,
        feeType: String(feeType || "School Fee"),
        receiptNumber,
        receiptSnapshot,
        receivedBy: adminUserId,
        createdAt: new Date(),
    };

    const payment = {
        totalFee,
        paidAmount: newPaidAmount,
        dueAmount: newDueAmount,
        paymentStatus,
        paymentDate: parsedPaymentDate,
    };

    const updatedStudent = await recordStudentPayment(
        student._id,
        previouslyPaid,
        payment,
        paymentEntry
    );

    if (!updatedStudent) {
        const conflictError = new Error(
            "Payment could not be recorded because the student's balance changed. Please refresh and try again."
        );

        conflictError.code = "PAYMENT_CONFLICT";

        throw conflictError;
    }

    await notifyAdminPaymentSuccess({
        student,
        paymentEntry,
        paymentStatus,
    });

    return {
        studentId: student.studentId,
        totalFee,
        paidAmount: newPaidAmount,
        dueAmount: newDueAmount,
        paymentStatus,
        paymentEntry,
        receiptNumber,
        receiptSnapshot,
    };
};

// Get Students Page (Admin All Students list)
export const getAdminStudentsPage = async (query = {}) => {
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

    if (accountStatus && !["ACTIVE", "INACTIVE"].includes(accountStatus)) {
        throw new Error("Invalid account status.");
    }

    return await getStudentsPage({
        search: String(query.search || "").trim(),
        className: String(query.className || "").trim(),
        sectionName: String(query.sectionName || "").trim(),
        accountStatus,
        page,
        limit,
    });
};

// Get Student Details (Admin)
export const getAdminStudentDetails = async (studentId) => {
    const student = await getStudentById(studentId);

    if (!student) {
        return null;
    }

    const loginEmail = await getLoginEmailByUserId(student.userId);

    return {
        ...student,
        paymentHistory: sortPaymentHistoryNewestFirst(student.paymentHistory),
        loginEmail,
    };
};

// Update Student By Admin
export const updateStudentByAdmin = async (studentId, patchData = {}) => {
    const allowedFields = new Set([
        "name",
        "dateOfBirth",
        "gender",
        "bloodGroup",
        "phone",
        "image",
        "address",
        "academicYear",
        "classId",
        "className",
        "sectionId",
        "sectionName",
        "rollNumber",
        "guardianName",
        "guardianRelationship",
        "guardianPhone",
        "guardianAddress",
        "accountStatus",
    ]);

    const providedFields = Object.keys(patchData || {});

    if (providedFields.length === 0) {
        throw new Error("No student information provided.");
    }

    for (const field of providedFields) {
        if (!allowedFields.has(field)) {
            throw new Error(`${field} cannot be updated.`);
        }
    }

    const student = await getStudentById(studentId);

    if (!student) {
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
    applyStringField("phone");
    applyStringField("image");
    applyStringField("address", { required: true });

    if (patchData.dateOfBirth !== undefined) {
        if (typeof patchData.dateOfBirth !== "string") {
            throw new Error("dateOfBirth must be a string.");
        }

        const birthDate = new Date(patchData.dateOfBirth);

        if (Number.isNaN(birthDate.getTime())) {
            throw new Error("Invalid date of birth.");
        }

        if (
            student.admissionDate &&
            birthDate >= new Date(student.admissionDate)
        ) {
            throw new Error(
                "Date of birth must be before admission date."
            );
        }

        updateData.dateOfBirth = birthDate;
    }

    if (patchData.gender !== undefined) {
        if (!["Male", "Female", "Other"].includes(patchData.gender)) {
            throw new Error("Invalid gender.");
        }

        updateData.gender = patchData.gender;
    }

    // Academic Information
    const academicFields = [
        "classId",
        "className",
        "sectionId",
        "sectionName",
    ];

    const academicInfoProvided = academicFields.some(
        (field) => patchData[field] !== undefined
    );

    if (academicInfoProvided) {
        const { classId, sectionId } = patchData;

        if (
            typeof classId !== "string" ||
            !classId.trim() ||
            typeof sectionId !== "string" ||
            !sectionId.trim()
        ) {
            throw new Error("Class and section are required.");
        }

        const selectedClass = await getClassById(classId.trim());

        if (!selectedClass || selectedClass.status !== "ACTIVE") {
            throw new Error("Selected class is not active.");
        }

        const selectedSection = await getSectionById(sectionId.trim());

        if (
            !selectedSection ||
            selectedSection.status !== "ACTIVE" ||
            selectedSection.classId !== selectedClass.classId
        ) {
            throw new Error(
                "Invalid section for the selected class."
            );
        }

        updateData.classId = selectedClass.classId;
        updateData.className = selectedClass.name;
        updateData.sectionId = selectedSection.sectionId;
        updateData.sectionName = selectedSection.name;
    }

    applyStringField("rollNumber", { required: true });

    if (patchData.academicYear !== undefined) {
        applyStringField("academicYear", { required: true });

        if (!/^\d{4}-\d{4}$/.test(updateData.academicYear)) {
            throw new Error(
                "Academic year must be in YYYY-YYYY format."
            );
        }
    }

    // Guardian Information
    applyStringField("guardianName", {
        required: true,
        target: "guardian.name",
    });

    applyStringField("guardianRelationship", {
        required: true,
        target: "guardian.relationship",
    });

    applyStringField("guardianPhone", {
        required: true,
        target: "guardian.phone",
    });

    applyStringField("guardianAddress", {
        target: "guardian.address",
    });

    // Account Information
    if (patchData.accountStatus !== undefined) {
        if (!["ACTIVE", "INACTIVE"].includes(patchData.accountStatus)) {
            throw new Error("Invalid account status.");
        }

        updateData.accountStatus = patchData.accountStatus;
    }

    if (Object.keys(updateData).length === 0) {
        throw new Error("No valid student information provided.");
    }

    return await updateStudentByStudentId(studentId, updateData);
};
