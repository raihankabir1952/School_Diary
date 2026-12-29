
import express from "express";
import {
  verifyAuth,
  allowRoles,
} from "../../middlewares/auth.middleware.js";

import {
  createActivityController,
  getAllActivitiesController,
  getPublishedActivitiesController,
  getPublishedActivityByIdController,
  getActivityByIdController,
  updateActivityController,
  cancelActivityController,
  deleteActivityController,
} from "./activity.controller.js";

const router = express.Router();

// Public: Get published activities
router.get("/published", getPublishedActivitiesController);

// Public: Get single published activity
router.get(
  "/published/:id",
  getPublishedActivityByIdController
);

router.use(verifyAuth);

// Admin / Coordinator: View all activities
router.get(
  "/",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  getAllActivitiesController
);

// Admin / Coordinator: View single activity
router.get(
  "/:id",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  getActivityByIdController
);

// Admin / Coordinator: Create activity
router.post(
  "/",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  createActivityController
);

// Admin / Coordinator: Update activity
router.patch(
  "/:id",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  updateActivityController
);

// Admin / Coordinator: Cancel activity
router.patch(
  "/:id/cancel",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  cancelActivityController
);

// Admin / Coordinator: Delete activity
router.delete(
  "/:id",
  allowRoles("ADMIN", "ACTIVITY_COORDINATOR"),
  deleteActivityController
);

export default router;
