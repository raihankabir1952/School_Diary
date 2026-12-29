import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { toNodeHandler } from "better-auth/node";

import { auth } from "./config/auth.js";

// Routes
import userRoutes from "./modules/users/user.routes.js";
import studentRoutes from "./modules/students/student.routes.js";
import teacherRoutes from "./modules/teachers/teacher.routes.js";
import academicRoutes from "./modules/academics/academic.routes.js";
import routineRoutes from "./modules/routines/routine.routes.js";
import noticeRoutes from "./modules/notices/notice.routes.js";
import leaveRoutes from "./modules/leaves/leave.routes.js";
import activityRoutes from "./modules/activities/activity.routes.js";
import statisticsRoutes from "./modules/statistics/statistics.routes.js";
import parentRoutes from "./modules/parents/parent.routes.js";
import examRoutes from "./modules/exams/exam.routes.js";
import homeworkRoutes from "./modules/homework/homework.routes.js";
import diaryRoutes from "./modules/diary/diary.routes.js";
import attendanceRoutes from "./modules/attendance/attendance.routes.js";
import paymentRoutes from "./modules/payments/payment.routes.js";
import receiptRoutes from "./modules/payments/receipt.routes.js";
import uploadRoutes from "./modules/uploads/upload.routes.js";
import aiRoutes from "./modules/ai/ai.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";

dotenv.config();

const app = express();

// Allowed Frontend Origins
const allowedOrigins = [
    "http://localhost:3000",
    ...(process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(",").map((origin) =>
              origin.trim()
          )
        : []),
];

// Payment Callback Paths
const paymentCallbackPaths = [
    "/api/payments/success",
    "/api/payments/fail",
    "/api/payments/cancel",
    "/api/payments/ipn",
];

// Request Logging
app.use((req, res, next) => {
    console.log("--------------------------------");
    console.log("Request Method:", req.method);
    console.log("Request URL:", req.originalUrl);
    console.log("Request Origin:", req.headers.origin || "No Origin");
    console.log("--------------------------------");

    next();
});

// CORS Configuration
app.use((req, res, next) => {
    const isPaymentCallback =
        paymentCallbackPaths.includes(req.path);

    const origin = req.headers.origin;

    // Payment callbacks do not need browser CORS access.
    // Allow the gateway callback request to reach payment verification.
    if (isPaymentCallback) {
        return next();
    }

    // Normal API CORS handling
    cors({
        origin: (requestOrigin, callback) => {
            if (
                !requestOrigin ||
                allowedOrigins.includes(requestOrigin)
            ) {
                return callback(null, true);
            }

            console.error(
                "Blocked CORS Origin:",
                requestOrigin
            );

            return callback(
                new Error("Not allowed by CORS")
            );
        },
        credentials: true,
        exposedHeaders: ["Content-Disposition"],
    })(req, res, next);
});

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
app.use("/api/ai", aiRoutes);
app.use("/api/uploads", uploadRoutes);

// Health Check
app.get("/", (req, res) => {
    res.send("School Diary API is running!");
});

export default app;