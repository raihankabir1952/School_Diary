
import express from "express";
import {
  verifyAuth,
  allowRoles,
} from "../../middlewares/auth.middleware.js";

import {
  createActivityController,
  getAllActivitiesController,
  getPublishedActivitiesController,
  getActivityByIdController,
  updateActivityController,
  cancelActivityController,
  deleteActivityController,
} from "./activity.controller.js";

const router = express.Router();

// Public: Get published activities (no login required)
router.get("/published", getPublishedActivitiesController);

router.use(verifyAuth);

// View Activities
router.get(
  "/",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  getAllActivitiesController
);

// View Single Activity
router.get(
  "/:id",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  getActivityByIdController
);

// Create Activity
router.post(
  "/",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  createActivityController
);

// Update Activity
router.patch(
  "/:id",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  updateActivityController
);

// Cancel Activity
router.patch(
  "/:id/cancel",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  cancelActivityController
);

// Delete Activity
router.delete(
  "/:id",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  deleteActivityController
);

export default router;
