
import { activityCollection, ACTIVITY_STATUS } from "./activity.model.js";

export const createActivity = async (activityData) => {
  const activity = {
    ...activityData,
    image: "",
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

export const getActivityById = async (id) => {
  return await activityCollection().findOne({ _id: id });
};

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
