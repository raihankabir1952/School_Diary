import { connectDB } from "./db.js";

import { createActivityIndexes } from "../modules/activities/activity.model.js";
import { ensureRoutineSchema } from "../modules/routines/routine.model.js";
import { ensureParentStudentIndexes } from "../modules/parents/parent.service.js";
import {
    ensureExamIndexes,
    seedExamTypesIfEmpty,
} from "../modules/exams/exam.model.js";
import { ensureAttendanceIndexes } from "../modules/attendance/attendance.model.js";
import { createPaymentIndexes } from "../modules/payments/payment.model.js";
import { createAIConversationIndexes } from "../modules/ai/ai.model.js";
import { ensureNotificationIndexes } from "../modules/notifications/notification.model.js";

let initializationPromise = null;

const initializeApp = async () => {
    if (initializationPromise) {
        return initializationPromise;
    }

    initializationPromise = (async () => {
        await connectDB();

        await ensureRoutineSchema();
        await createActivityIndexes();
        await createPaymentIndexes();
        await ensureParentStudentIndexes();
        await ensureAttendanceIndexes();
        await ensureExamIndexes();
        await seedExamTypesIfEmpty();
        await ensureNotificationIndexes();

        try {
            await createAIConversationIndexes();
        } catch (error) {
            console.error(
                "AI conversation index creation skipped:",
                error.message
            );
        }

        console.log("School Diary initialization completed!");
    })().catch((error) => {
        initializationPromise = null;
        throw error;
    });

    return initializationPromise;
};

export { initializeApp };