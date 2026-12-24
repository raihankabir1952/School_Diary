import express from "express";
import {
  getProfile,
  updateProfile,
} from "./user.controller.js";
import { verifyAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Get My Profile
router.get("/profile", verifyAuth, getProfile);

// Update My Profile
router.patch("/profile", verifyAuth, updateProfile);

export default router;