import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { toNodeHandler } from "better-auth/node";
import { connectDB } from "./config/db.js";
import { auth } from "./config/auth.js";
import userRoutes from "./modules/users/user.routes.js";
import studentRoutes from "./modules/students/student.routes.js";
import teacherRoutes from "./modules/teachers/teacher.routes.js";
import academicRoutes from "./modules/academics/academic.routes.js";
import routineRoutes from "./modules/routines/routine.routes.js";
import noticeRoutes from "./modules/notices/notice.routes.js";
import leaveRoutes from "./modules/leaves/leave.routes.js";

dotenv.config();

const app = express();

// CORS
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

// Better Auth Route
app.all("/api/auth/*splat", toNodeHandler(auth));

// Middleware
app.use(express.json());

// User Routes
app.use("/api/users", userRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/academics", academicRoutes);
app.use("/api/routines", routineRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/leaves", leaveRoutes);

// Test Route
app.get("/", (req, res) => {
  res.send("School Diary API is running!");
});

// Server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`School Diary API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();