
import { ObjectId } from "mongodb";
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_STATUS,
} from "./activity.model.js";

import {
  createActivity,
  getAllActivities,
  getActivityById,
  getPublishedActivityById,
  updateActivity,
  cancelActivity,
  deleteActivity,
} from "./activity.service.js";

import {
  notifyActivityPublished,
  notifyActivityCancelled,
} from "../notifications/notification.events.js";

const isValidObjectId = (id) => ObjectId.isValid(id);

// Create Activity
export const createActivityController = async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      activityDate,
      startTime,
      endTime,
      venue,
      image,
    } = req.body;

    if (
      !title ||
      !category ||
      !description ||
      !activityDate ||
      !startTime ||
      !endTime ||
      !venue
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    if (!Object.values(ACTIVITY_CATEGORIES).includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity category.",
      });
    }

    if (endTime <= startTime) {
      return res.status(400).json({
        success: false,
        message: "End time must be later than start time.",
      });
    }

    const activity = await createActivity({
      title: title.trim(),
      category,
      description: description.trim(),
      activityDate,
      startTime,
      endTime,
      venue: venue.trim(),
      image: typeof image === "string" ? image.trim() : "",
      createdBy: req.user.id,
      coordinatorName: req.user.name,
    });

    return res.status(201).json({
      success: true,
      message: "Activity created successfully.",
      data: activity,
    });
  } catch (error) {
    console.error("Create activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create activity.",
    });
  }
};

// Get All Activities
export const getAllActivitiesController = async (req, res) => {
  try {
    const { status, category } = req.query;

    if (
      status &&
      !Object.values(ACTIVITY_STATUS).includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity status.",
      });
    }

    if (
      category &&
      !Object.values(ACTIVITY_CATEGORIES).includes(category)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity category.",
      });
    }

    const activities = await getAllActivities({ status, category });

    return res.status(200).json({
      success: true,
      message: "Activities retrieved successfully.",
      data: activities,
    });
  } catch (error) {
    console.error("Get activities error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve activities.",
    });
  }
};

// Get Published Activities (Public)
export const getPublishedActivitiesController = async (req, res) => {
  try {
    const activities = await getAllActivities({
      status: ACTIVITY_STATUS.PUBLISHED,
    });

    return res.status(200).json({
      success: true,
      message: "Published activities retrieved successfully.",
      data: activities,
    });
  } catch (error) {
    console.error("Get published activities error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve activities.",
    });
  }
};

// Get Single Published Activity (Public)
export const getPublishedActivityByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID.",
      });
    }

    const activity = await getPublishedActivityById(new ObjectId(id));

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Activity retrieved successfully.",
      data: activity,
    });
  } catch (error) {
    console.error("Get published activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve activity.",
    });
  }
};

// Get Single Activity (Admin / Coordinator)
export const getActivityByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID.",
      });
    }

    const activity = await getActivityById(new ObjectId(id));

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: activity,
    });
  } catch (error) {
    console.error("Get activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve activity.",
    });
  }
};

// Update Activity
export const updateActivityController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID.",
      });
    }

    const {
      title,
      category,
      description,
      activityDate,
      startTime,
      endTime,
      venue,
      status,
      image,
    } = req.body;

    // Status-only update
    if (status !== undefined && !title) {
      if (!Object.values(ACTIVITY_STATUS).includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid activity status.",
        });
      }

      const activityObjectId = new ObjectId(id);
      const existingActivity = await getActivityById(activityObjectId);

      if (!existingActivity) {
        return res.status(404).json({
          success: false,
          message: "Activity not found.",
        });
      }

      const statusResult = await updateActivity(activityObjectId, {
        status,
      });

      if (!statusResult.matchedCount) {
        return res.status(404).json({
          success: false,
          message: "Activity not found.",
        });
      }

      if (
        status === ACTIVITY_STATUS.PUBLISHED &&
        existingActivity.status !== ACTIVITY_STATUS.PUBLISHED
      ) {
        await notifyActivityPublished({
          ...existingActivity,
          status: ACTIVITY_STATUS.PUBLISHED,
        });
      } else if (
        status === ACTIVITY_STATUS.CANCELLED &&
        existingActivity.status === ACTIVITY_STATUS.PUBLISHED
      ) {
        await notifyActivityCancelled({
          ...existingActivity,
          status: ACTIVITY_STATUS.CANCELLED,
        });
      }

      return res.status(200).json({
        success: true,
        message: "Activity status updated successfully.",
      });
    }

    if (
      !title ||
      !category ||
      !description ||
      !activityDate ||
      !startTime ||
      !endTime ||
      !venue
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    if (!Object.values(ACTIVITY_CATEGORIES).includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity category.",
      });
    }

    if (endTime <= startTime) {
      return res.status(400).json({
        success: false,
        message: "End time must be later than start time.",
      });
    }

    const updateData = {
      title: title.trim(),
      category,
      description: description.trim(),
      activityDate,
      startTime,
      endTime,
      venue: venue.trim(),
    };

    if (typeof image === "string") {
      updateData.image = image.trim();
    }

    const result = await updateActivity(
      new ObjectId(id),
      updateData
    );

    if (!result.matchedCount) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Activity updated successfully.",
    });
  } catch (error) {
    console.error("Update activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update activity.",
    });
  }
};

// Cancel Activity
export const cancelActivityController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID.",
      });
    }

    const activityObjectId = new ObjectId(id);
    const existingActivity = await getActivityById(activityObjectId);

    if (!existingActivity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
      });
    }

    const result = await cancelActivity(activityObjectId);

    if (!result.matchedCount) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
      });
    }

    if (existingActivity.status === ACTIVITY_STATUS.PUBLISHED) {
      await notifyActivityCancelled({
        ...existingActivity,
        status: ACTIVITY_STATUS.CANCELLED,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Activity cancelled successfully.",
    });
  } catch (error) {
    console.error("Cancel activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel activity.",
    });
  }
};

// Delete Activity
export const deleteActivityController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID.",
      });
    }

    const result = await deleteActivity(new ObjectId(id));

    if (!result.deletedCount) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Activity deleted successfully.",
    });
  } catch (error) {
    console.error("Delete activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete activity.",
    });
  }
};
