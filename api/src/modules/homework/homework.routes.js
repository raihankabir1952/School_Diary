import express from "express";
import { verifyAuth } from "../../middlewares/auth.middleware.js";

import {
  createHomework,
  getMyHomework,
  updateHomework,
  deleteHomework,
  getStudentHomework,
  getParentHomework,
} from "./homework.controller.js";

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
  createHomework
);

router.get(
  "/my",
  verifyAuth,
  allowRoles("TEACHER"),
  getMyHomework
);

router.patch(
  "/:homeworkId",
  verifyAuth,
  allowRoles("TEACHER"),
  updateHomework
);

router.delete(
  "/:homeworkId",
  verifyAuth,
  allowRoles("TEACHER"),
  deleteHomework
);

// Student route
router.get(
  "/student/my",
  verifyAuth,
  allowRoles("STUDENT"),
  getStudentHomework
);

// Parent route
router.get(
  "/parent/my",
  verifyAuth,
  allowRoles("PARENT"),
  getParentHomework
);

export default router;