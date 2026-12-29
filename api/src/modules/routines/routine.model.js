import { getDB } from "../../config/db.js";

const routinesCollection = () => getDB().collection("classRoutines");
const countersCollection = () => getDB().collection("counters");

export const ROUTINE_WEEKDAYS = Object.freeze([
    "Saturday",
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
]);

const WEEKDAY_SET = new Set(ROUTINE_WEEKDAYS);

const INDEX_DEFINITIONS = [
    {
        key: { routineId: 1 },
        options: { unique: true, name: "unique_routine_id" },
    },
    {
        key: { classId: 1, sectionId: 1, day: 1 },
        options: { name: "routine_by_class_section_day" },
    },
    {
        key: { classId: 1, sectionId: 1, day: 1, startTime: 1 },
        options: { name: "routine_by_class_section_day_time" },
    },
    {
        key: { teacherId: 1, day: 1, startTime: 1, endTime: 1 },
        options: { name: "routine_by_teacher_day_time" },
    },
];

const LEGACY_DAY_INDEXES = [
    {
        name: "routine_by_class_section_day",
        key: { classId: 1, sectionId: 1, dayOfWeek: 1 },
    },
    {
        name: "routine_by_class_section_day_time",
        key: { classId: 1, sectionId: 1, dayOfWeek: 1, startTime: 1 },
    },
];

const sameIndexKey = (left = {}, right = {}) => {
    const leftEntries = Object.entries(left);
    const rightEntries = Object.entries(right);

    return (
        leftEntries.length === rightEntries.length &&
        leftEntries.every(
            ([field, direction], index) =>
                rightEntries[index]?.[0] === field &&
                rightEntries[index]?.[1] === direction
        )
    );
};

const listRoutineIndexes = async (collection) => {
    try {
        return await collection.listIndexes().toArray();
    } catch (error) {
        // A brand-new database may not have the collection yet.
        if (error?.code === 26 || error?.codeName === "NamespaceNotFound") {
            return [];
        }

        throw error;
    }
};

// Idempotently convert legacy dayOfWeek documents to the canonical day field.
// Existing IDs, counter values and unrelated fields are left untouched.
export const migrateRoutineWeekdayField = async () => {
    const collection = routinesCollection();
    const docs = await collection
        .find(
            {
                $or: [
                    { dayOfWeek: { $exists: true } },
                    { day: { $exists: false } },
                ],
            },
            {
                projection: {
                    _id: 1,
                    routineId: 1,
                    day: 1,
                    dayOfWeek: 1,
                },
            }
        )
        .toArray();

    const summary = {
        migratedLegacyOnly: 0,
        normalizedBothFields: 0,
        totalUpdated: 0,
    };

    for (const doc of docs) {
        const routineLabel = doc.routineId || String(doc._id);
        const hasDay = Object.prototype.hasOwnProperty.call(doc, "day");
        const hasLegacyDay = Object.prototype.hasOwnProperty.call(
            doc,
            "dayOfWeek"
        );

        if (hasDay && hasLegacyDay) {
            if (!WEEKDAY_SET.has(doc.day)) {
                throw new Error(
                    `Routine ${routineLabel} has an invalid day value.`
                );
            }

            if (!WEEKDAY_SET.has(doc.dayOfWeek)) {
                throw new Error(
                    `Routine ${routineLabel} has an invalid legacy dayOfWeek value.`
                );
            }

            if (doc.day !== doc.dayOfWeek) {
                throw new Error(
                    `Routine ${routineLabel} has conflicting day and dayOfWeek values.`
                );
            }

            const result = await collection.updateOne(
                {
                    _id: doc._id,
                    day: doc.day,
                    dayOfWeek: doc.dayOfWeek,
                },
                { $unset: { dayOfWeek: "" } }
            );

            if (result.modifiedCount === 1) {
                summary.normalizedBothFields += 1;
                summary.totalUpdated += 1;
                continue;
            }

            const refreshed = await collection.findOne(
                { _id: doc._id },
                { projection: { day: 1, dayOfWeek: 1 } }
            );

            if (
                refreshed?.day !== doc.day ||
                Object.prototype.hasOwnProperty.call(
                    refreshed || {},
                    "dayOfWeek"
                )
            ) {
                throw new Error(
                    `Routine ${routineLabel} could not be normalized safely.`
                );
            }

            continue;
        }

        if (hasLegacyDay) {
            if (!WEEKDAY_SET.has(doc.dayOfWeek)) {
                throw new Error(
                    `Routine ${routineLabel} has an invalid legacy dayOfWeek value.`
                );
            }

            const result = await collection.updateOne(
                {
                    _id: doc._id,
                    day: { $exists: false },
                    dayOfWeek: doc.dayOfWeek,
                },
                {
                    $set: { day: doc.dayOfWeek },
                    $unset: { dayOfWeek: "" },
                }
            );

            if (result.modifiedCount === 1) {
                summary.migratedLegacyOnly += 1;
                summary.totalUpdated += 1;
                continue;
            }

            const refreshed = await collection.findOne(
                { _id: doc._id },
                { projection: { day: 1, dayOfWeek: 1 } }
            );

            if (
                refreshed?.day !== doc.dayOfWeek ||
                Object.prototype.hasOwnProperty.call(
                    refreshed || {},
                    "dayOfWeek"
                )
            ) {
                throw new Error(
                    `Routine ${routineLabel} could not be migrated safely.`
                );
            }

            continue;
        }

        throw new Error(`Routine ${routineLabel} is missing the day field.`);
    }

    const [remainingLegacy, missingDay] = await Promise.all([
        collection.countDocuments({ dayOfWeek: { $exists: true } }),
        collection.countDocuments({ day: { $exists: false } }),
    ]);

    if (remainingLegacy > 0 || missingDay > 0) {
        throw new Error(
            `Routine weekday migration incomplete: legacy=${remainingLegacy}, missingDay=${missingDay}.`
        );
    }

    return summary;
};

// Replace only the obsolete weekday indexes; never touch unrelated indexes
// or the unique routine ID index.
export const ensureRoutineIndexes = async () => {
    const collection = routinesCollection();
    const existing = await listRoutineIndexes(collection);
    const droppedLegacyIndexes = [];

    for (const legacy of LEGACY_DAY_INDEXES) {
        const current = existing.find((index) => index.name === legacy.name);

        if (current && sameIndexKey(current.key, legacy.key)) {
            await collection.dropIndex(legacy.name);
            droppedLegacyIndexes.push(legacy.name);
        }
    }

    for (const definition of INDEX_DEFINITIONS) {
        const current = existing.find(
            (index) =>
                index.name === definition.options.name &&
                !droppedLegacyIndexes.includes(index.name)
        );

        if (current) {
            if (!sameIndexKey(current.key, definition.key)) {
                throw new Error(
                    `Index ${definition.options.name} exists with an unexpected key.`
                );
            }

            if (definition.options.unique && current.unique !== true) {
                throw new Error(
                    `Index ${definition.options.name} must remain unique.`
                );
            }

            if (!definition.options.unique && current.unique === true) {
                throw new Error(
                    `Index ${definition.options.name} must remain non-unique.`
                );
            }
        }

        await collection.createIndex(definition.key, definition.options);
    }

    return { droppedLegacyIndexes };
};

// Run during server startup and from the migration script.
export const ensureRoutineSchema = async () => {
    const migration = await migrateRoutineWeekdayField();
    const indexes = await ensureRoutineIndexes();

    return { ...migration, ...indexes };
};

// Generate sequential routine ID
export const generateRoutineId = async () => {
    const result = await countersCollection().findOneAndUpdate(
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
    const now = new Date();
    const result = await routinesCollection().insertOne({
        ...doc,
        createdAt: now,
        updatedAt: now,
    });

    return await routinesCollection().findOne({
        _id: result.insertedId,
    });
};

export const getRoutineById = async (routineId) =>
    await routinesCollection().findOne({ routineId });

export const getRoutines = async (filters = {}) =>
    await routinesCollection()
        .find(filters)
        .sort({ dayOrder: 1, startTime: 1 })
        .toArray();

export const updateRoutine = async (routineId, updateData) => {
    await routinesCollection().updateOne(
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
    await routinesCollection().deleteOne({ routineId });

// AI Assistant read-only helper: compact routine search.
export const searchRoutinesForAI = async (query, limit = 8) => {
    const cleanQuery = String(query || "").trim();

    if (!cleanQuery) return [];

    const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = { $regex: escaped, $options: "i" };

    return await routinesCollection()
        .find(
            {
                $or: [
                    { teacherName: regex },
                    { day: regex },
                    { routineId: regex },
                    { className: regex },
                    { sectionName: regex },
                    { subjectName: regex },
                ],
            },
            {
                projection: {
                    _id: 0,
                    routineId: 1,
                    classId: 1,
                    className: 1,
                    sectionId: 1,
                    sectionName: 1,
                    subjectId: 1,
                    subjectName: 1,
                    teacherId: 1,
                    teacherName: 1,
                    day: 1,
                    startTime: 1,
                    endTime: 1,
                },
            }
        )
        .sort({ dayOrder: 1, startTime: 1 })
        .limit(limit)
        .toArray();
};
