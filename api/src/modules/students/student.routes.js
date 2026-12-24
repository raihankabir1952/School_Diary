
import express from "express";
import {
  createStudentProfile,
  getStudents,
  getStudentDetails,
} from "./student.controller.js";
import { verifyAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Admin Only
const verifyAdmin = (req, res, next) => {
  if (req.user?.userRole !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin only.",
    });
  }

  next();
};

// Student Routes
router.post("/", verifyAuth, verifyAdmin, createStudentProfile);
router.get("/", verifyAuth, verifyAdmin, getStudents);
router.get("/:studentId", verifyAuth, verifyAdmin, getStudentDetails);

export default router;
