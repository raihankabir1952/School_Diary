import {
  getUserById,
  updateUserById,
} from "./user.model.js";

// Get My Profile
export const getMyProfile = async (userId) => {
  const user = await getUserById(userId);

  if (!user) {
    throw new Error("User not found.");
  }

  return user;
};

// Update My Profile
export const updateMyProfile = async (userId, profileData) => {
  const updateData = {};

  if (profileData.name !== undefined) {
    const name = profileData.name.trim();

    if (!name) {
      throw new Error("Name is required.");
    }

    updateData.name = name;
  }

  if (profileData.image !== undefined) {
    updateData.image = profileData.image;
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error("No valid profile information provided.");
  }

  const updatedUser = await updateUserById(userId, updateData);

  if (!updatedUser) {
    throw new Error("User not found.");
  }

  return updatedUser;
};