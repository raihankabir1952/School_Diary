import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const usersCollection = db.collection("user");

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