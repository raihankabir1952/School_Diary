
import { getDB } from "../../config/db.js";

const COLLECTION_NAME = "activities";

const activityCollection = () => getDB().collection(COLLECTION_NAME);

export const ACTIVITY_CATEGORIES = {
  SPORTS: "SPORTS",
  CULTURAL: "CULTURAL",
  ACADEMIC: "ACADEMIC",
  OTHERS: "OTHERS",
};

export const ACTIVITY_STATUS = {
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
  CANCELLED: "CANCELLED",
};

export const createActivityIndexes = async () => {
  await activityCollection().createIndex({ title: 1 });
  await activityCollection().createIndex({ status: 1 });
  await activityCollection().createIndex({ activityDate: 1 });
  await activityCollection().createIndex({ createdAt: -1 });
};

export { activityCollection };
