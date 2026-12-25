
import { db } from "../../config/db.js";

const routinesCollection = db.collection("classRoutines");
const countersCollection = db.collection("counters");

// Indexes
const indexDefinitions = [
    [
        routinesCollection,
        { routineId: 1 },
        { unique: true, name: "unique_routine_id" },
    ],
    [
        routinesCollection,
        { classId: 1, sectionId: 1, dayOfWeek: 1 },
        { name: "routine_by_class_section_day" },
    ],
    [
        routinesCollection,
        { classId: 1, sectionId: 1, dayOfWeek: 1, startTime: 1 },
        { name: "routine_by_class_section_day_time" },
    ],
];

for (const [collection, keys, options] of indexDefinitions) {
    collection.createIndex(keys, options).catch((error) => {
        console.error("Routine index creation failed:", error.message);
    });
}

// Generate sequential routine ID
export const generateRoutineId = async () => {
    const result = await countersCollection.findOneAndUpdate(
        { _id: "routine" },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: "after" }
    );

    const counter = result.value || result;
    const serial = String(counter.sequence).padStart(3, "0");

    return `RTN-${serial}`;
};

// ----- Routines -----

export const createRoutine = async (doc) => {
    const result = await routinesCollection.insertOne({
        ...doc,
        createdAt: new Date(),
        updatedAt: new Date(),
    });

    return await routinesCollection.findOne({
        _id: result.insertedId,
    });
};

export const getRoutineById = async (routineId) =>
    await routinesCollection.findOne({ routineId });

export const getRoutines = async (filters = {}) =>
    await routinesCollection
        .find(filters)
        .sort({ dayOrder: 1, startTime: 1 })
        .toArray();

export const updateRoutine = async (routineId, updateData) => {
    await routinesCollection.updateOne(
        { routineId },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        }
    );

    return await getRoutineById(routineId);
};

export const deleteRoutine = async (routineId) =>
    await routinesCollection.deleteOne({ routineId });
