
import { activityCollection, ACTIVITY_STATUS } from "./activity.model.js";

// Create Activity
export const createActivity = async (activityData) => {
  const activity = {
    ...activityData,
    image: activityData.image || "",
    status: ACTIVITY_STATUS.DRAFT,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await activityCollection().insertOne(activity);

  return {
    ...activity,
    _id: result.insertedId,
  };
};

// Get All Activities
export const getAllActivities = async (filters = {}) => {
  const query = {};

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.category) {
    query.category = filters.category;
  }

  return await activityCollection()
    .find(query)
    .sort({ activityDate: 1 })
    .toArray();
};

// Get Single Activity
export const getActivityById = async (id) => {
  return await activityCollection().findOne({ _id: id });
};

// Get Single Published Activity (Public)
export const getPublishedActivityById = async (id) => {
  return await activityCollection().findOne({
    _id: id,
    status: ACTIVITY_STATUS.PUBLISHED,
  });
};

// Update Activity
export const updateActivity = async (id, updateData) => {
  return await activityCollection().updateOne(
    { _id: id },
    {
      $set: {
        ...updateData,
        updatedAt: new Date(),
      },
    }
  );
};

// Cancel Activity
export const cancelActivity = async (id) => {
  return await activityCollection().updateOne(
    { _id: id },
    {
      $set: {
        status: ACTIVITY_STATUS.CANCELLED,
        updatedAt: new Date(),
      },
    }
  );
};

// Delete Activity
export const deleteActivity = async (id) => {
  return await activityCollection().deleteOne({
    _id: id,
  });
};
