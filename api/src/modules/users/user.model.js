import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const usersCollection = db.collection("user");
const countersCollection = db.collection("counters");

// Get User By ID
export const getUserById = async (userId) => {
  if (!ObjectId.isValid(userId)) {
    return null;
  }

  return await usersCollection.findOne(
    { _id: new ObjectId(userId) },
    {
      projection: {
        _id: 1,
        name: 1,
        email: 1,
        image: 1,
        phone: 1,
        gender: 1,
        dateOfBirth: 1,
        address: 1,
        userRole: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    }
  );
};

// Update User Profile
export const updateUserById = async (userId, updateData) => {
  if (!ObjectId.isValid(userId)) {
    return null;
  }

  await usersCollection.updateOne(
    { _id: new ObjectId(userId) },
    {
      $set: {
        ...updateData,
        updatedAt: new Date(),
      },
    }
  );

  return await getUserById(userId);
};

// Generate Activity Coordinator Login Email
export const generateCoordinatorCredentials = async () => {
  const result = await countersCollection.findOneAndUpdate(
    { _id: "activityCoordinator" },
    { $inc: { sequence: 1 } },
    { upsert: true, returnDocument: "after" }
  );

  const counter = result.value || result;
  const serial = String(counter.sequence).padStart(3, "0");

  return {
    loginEmail: `coordinator${serial}@schooldiary.com`,
  };
};