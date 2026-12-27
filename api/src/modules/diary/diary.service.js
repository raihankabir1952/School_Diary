
import { getDB } from "../../config/db.js";

const diaryCollection = () => getDB().collection("diaries");
const countersCollection = () => getDB().collection("counters");

// Generate Diary ID
const generateDiaryId = async () => {
    const year = new Date().getFullYear();

    const result = await countersCollection().findOneAndUpdate(
        { _id: `diary-${year}` },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return `DR-${year}-${serial}`;
};

// Create Diary
export const createDiary = async (diaryData) => {
    const now = new Date();

    const diary = {
        diaryId: await generateDiaryId(),
        ...diaryData,
        createdAt: now,
        updatedAt: now,
    };

    await diaryCollection().insertOne(diary);

    return diary;
};

// Get Diary by ID
export const getDiaryById = async (diaryId) => {
    return await diaryCollection().findOne({ diaryId });
};

// Get Diary created by a Teacher
export const getDiaryByTeacher = async (teacherId) => {
    return await diaryCollection()
        .find({ teacherId })
        .sort({ date: -1, createdAt: -1 })
        .toArray();
};

// Get All Diaries (Admin)
export const getAllDiaries = async () => {
    return await diaryCollection()
        .find({})
        .sort({ date: -1, createdAt: -1 })
        .toArray();
};

// Update Diary
export const updateDiaryById = async (
    diaryId,
    updateData,
    teacherId = null
) => {
    const filter = { diaryId };

    // Teacher can update only own diary
    if (teacherId) {
        filter.teacherId = teacherId;
    }

    const result = await diaryCollection().updateOne(
        filter,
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

    return await getDiaryById(diaryId);
};

// Delete Diary
export const deleteDiaryById = async (
    diaryId,
    teacherId = null
) => {
    const filter = { diaryId };

    // Teacher can delete only own diary
    if (teacherId) {
        filter.teacherId = teacherId;
    }

    const result = await diaryCollection().deleteOne(filter);

    return result.deletedCount > 0;
};

// Get Published Diary for a Class and Section
export const getDiaryForClass = async (
    classId,
    sectionId
) => {
    if (!classId || !sectionId) {
        return [];
    }

    return await diaryCollection()
        .find({
            classId,
            sectionId,
            status: "PUBLISHED",
        })
        .sort({ date: -1, createdAt: -1 })
        .toArray();
};
