import express from "express";

import {
  getProfile,
  updateProfile,
  removeProfileImage,
  createCoordinator,
} from "./user.controller.js";

import {
  verifyAuth,
  allowRoles,
} from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Get My Profile
router.get("/profile", verifyAuth, getProfile);

// Update My Profile
router.patch("/profile", verifyAuth, updateProfile);

// Remove Profile Image
router.delete("/profile-image", verifyAuth, removeProfileImage);

// Create Activity Coordinator (Admin Only)
router.post(
  "/coordinators",
  verifyAuth,
  allowRoles("ADMIN"),
  createCoordinator
);

export default router;