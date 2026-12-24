
import { db } from "../../config/db.js";

const studentsCollection = db.collection("students");
const countersCollection = db.collection("counters");

// Generate Student ID and Login Email
export const generateStudentCredentials = async (academicYear) => {
    const year =
        String(academicYear).match(/\d{4}/)?.[0] ||
        String(new Date().getFullYear());

    const result = await countersCollection.findOneAndUpdate(
        { _id: `student-${year}` },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return {
        studentId: `STU-${year}-${serial}`,
        loginEmail: `student${year}${serial}@schooldiary.com`,
    };
};

// Create Student
export const createStudent = async (studentData) => {
    const result = await studentsCollection.insertOne({
        ...studentData,
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    return await studentsCollection.findOne({
        _id: result.insertedId,
    });
};

// Get All Students
export const getAllStudents = async () => {
    return await studentsCollection
        .find({})
        .sort({ createdAt: -1 })
        .toArray();
};

// Get Student By ID
export const getStudentById = async (studentId) => {
    return await studentsCollection.findOne({ studentId });
};

// Get Student By User ID
export const getStudentByUserId = async (userId) => {
    return await studentsCollection.findOne({ userId });
};

// Update Student Profile
export const updateStudentByUserId = async (userId, updateData) => {
    await studentsCollection.updateOne(
        { userId },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        }
    );

    return await getStudentByUserId(userId);
};
