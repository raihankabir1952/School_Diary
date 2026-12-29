
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { toNodeHandler } from "better-auth/node";

import { connectDB } from "./config/db.js";
import { auth } from "./config/auth.js";
import { createActivityIndexes } from "./modules/activities/activity.model.js";

// Routes
import userRoutes from "./modules/users/user.routes.js";
import studentRoutes from "./modules/students/student.routes.js";
import teacherRoutes from "./modules/teachers/teacher.routes.js";
import academicRoutes from "./modules/academics/academic.routes.js";
import routineRoutes from "./modules/routines/routine.routes.js";
import { ensureRoutineSchema } from "./modules/routines/routine.model.js";
import noticeRoutes from "./modules/notices/notice.routes.js";
import leaveRoutes from "./modules/leaves/leave.routes.js";
import activityRoutes from "./modules/activities/activity.routes.js";
import statisticsRoutes from "./modules/statistics/statistics.routes.js";
import parentRoutes from "./modules/parents/parent.routes.js";
import {
    ensureParentStudentIndexes,
} from "./modules/parents/parent.service.js";
import examRoutes from "./modules/exams/exam.routes.js";
import {
    ensureExamIndexes,
    seedExamTypesIfEmpty,
} from "./modules/exams/exam.model.js";
import homeworkRoutes from "./modules/homework/homework.routes.js";
import diaryRoutes from "./modules/diary/diary.routes.js";
import attendanceRoutes from "./modules/attendance/attendance.routes.js";
import {
    ensureAttendanceIndexes,
} from "./modules/attendance/attendance.model.js";
import {
    createPaymentIndexes,
} from "./modules/payments/payment.model.js";
import paymentRoutes from "./modules/payments/payment.routes.js";
import receiptRoutes from "./modules/payments/receipt.routes.js";
import uploadRoutes from "./modules/uploads/upload.routes.js";
import aiRoutes from "./modules/ai/ai.routes.js";
import { createAIConversationIndexes } from "./modules/ai/ai.model.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import { ensureNotificationIndexes } from "./modules/notifications/notification.model.js";

dotenv.config();

const app = express();

// CORS Configuration
app.use(
    cors({
        origin: "http://localhost:3000",
        credentials: true,
        exposedHeaders: ["Content-Disposition"],
    })
);

// Better Auth
app.all("/api/auth/*splat", toNodeHandler(auth));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/academics", academicRoutes);
app.use("/api/routines", routineRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/homework", homeworkRoutes);

app.get("/api/homework/test", (req, res) => {
    res.json({
        success: true,
        message: "Homework route is registered!",
    });
});

app.use("/api/activities", activityRoutes);
app.use("/api/statistics", statisticsRoutes);
app.use("/api/parents", parentRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/diary", diaryRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/receipts", receiptRoutes);
app.use("/api/notifications", notificationRoutes);

// AI Routes (Admin Only)
app.use("/api/ai", aiRoutes);

// Upload Routes
app.use("/api/uploads", uploadRoutes);

// Test Route
app.get("/", (req, res) => {
    res.send("School Diary API is running!");
});

// Server Configuration
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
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
        } catch (indexError) {
            console.error(
                "AI conversation index creation skipped:",
                indexError.message
            );
        }

        app.listen(PORT, () => {
            console.log(`School Diary API running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
