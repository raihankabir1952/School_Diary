import { getDB } from "../../config/db.js";

const homeworkCollection = () => getDB().collection("homework");
const countersCollection = () => getDB().collection("counters");

// Generate Homework ID
const generateHomeworkId = async () => {
    const year = new Date().getFullYear();

    const result = await countersCollection().findOneAndUpdate(
        { _id: `homework-${year}` },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return `HW-${year}-${serial}`;
};

// Create Homework
export const createHomework = async (homeworkData) => {
    const now = new Date();

    const homework = {
        homeworkId: await generateHomeworkId(),
        ...homeworkData,
        createdAt: now,
        updatedAt: now,
    };

    await homeworkCollection().insertOne(homework);

    return homework;
};

// Get Homework by ID
export const getHomeworkById = async (homeworkId) => {
    return await homeworkCollection().findOne({ homeworkId });
};

// Get Homework created by a Teacher
export const getHomeworkByTeacher = async (teacherId) => {
    return await homeworkCollection()
        .find({ teacherId })
        .sort({ createdAt: -1 })
        .toArray();
};

// Update own Homework
export const updateHomeworkById = async (
    homeworkId,
    teacherId,
    updateData
) => {
    const result = await homeworkCollection().updateOne(
        {
            homeworkId,
            teacherId,
        },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        }
    );

    if (!result.matchedCount) {
        return null;
    }

    return await getHomeworkById(homeworkId);
};

// Delete own Homework
export const deleteHomeworkById = async (
    homeworkId,
    teacherId
) => {
    const result = await homeworkCollection().deleteOne({
        homeworkId,
        teacherId,
    });

    return result.deletedCount > 0;
};

// Get published Homework for a Class and Section
export const getHomeworkForClass = async (
    classId,
    sectionId
) => {
    if (!classId || !sectionId) {
        return [];
    }

    return await homeworkCollection()
        .find({
            classId,
            sectionId,
            status: "PUBLISHED",
        })
        .sort({ dueDate: 1, createdAt: -1 })
        .toArray();
};