
import express from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";
import {
  createLeaveApplication,
  createParentLeaveApplication,
  getMyLeaveApplications,
  getMyParentLeaveApplications,
  getAllLeaveApplications,
  reviewLeaveApplication,
} from "./leave.controller.js";

const router = express.Router();

// Role authorization
const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.userRole)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action.",
      });
    }

    next();
  };
};

// Teacher routes
router.post(
  "/",
  verifyAuth,
  allowRoles("TEACHER"),
  createLeaveApplication
);

router.get(
  "/my",
  verifyAuth,
  allowRoles("TEACHER"),
  getMyLeaveApplications
);

// Parent routes (leave for a linked child — relationship verified server-side)
router.post(
  "/parent",
  verifyAuth,
  allowRoles("PARENT"),
  createParentLeaveApplication
);

router.get(
  "/parent/my",
  verifyAuth,
  allowRoles("PARENT"),
  getMyParentLeaveApplications
);

// Admin routes
router.get(
  "/admin/all",
  verifyAuth,
  allowRoles("ADMIN"),
  getAllLeaveApplications
);

router.patch(
  "/admin/:leaveId/review",
  verifyAuth,
  allowRoles("ADMIN"),
  reviewLeaveApplication
);

export default router;
