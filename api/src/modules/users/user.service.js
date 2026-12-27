
import { auth } from "../../config/auth.js";

import {
  getUserById,
  updateUserById,
  generateCoordinatorCredentials,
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

  // Name
  if (profileData.name !== undefined) {
    if (typeof profileData.name !== "string") {
      throw new Error("Invalid name.");
    }

    const name = profileData.name.trim();

    if (!name) {
      throw new Error("Name is required.");
    }

    updateData.name = name;
  }

  // Phone
  if (profileData.phone !== undefined) {
    if (typeof profileData.phone !== "string") {
      throw new Error("Invalid phone number.");
    }

    updateData.phone = profileData.phone.trim();
  }

  // Gender
  if (profileData.gender !== undefined) {
    const allowedGenders = ["Male", "Female", "Other"];

    if (!allowedGenders.includes(profileData.gender)) {
      throw new Error("Invalid gender.");
    }

    updateData.gender = profileData.gender;
  }

  // Date Of Birth
  if (profileData.dateOfBirth !== undefined) {
    const date = new Date(profileData.dateOfBirth);

    if (
      !profileData.dateOfBirth ||
      Number.isNaN(date.getTime())
    ) {
      throw new Error("Invalid date of birth.");
    }

    updateData.dateOfBirth = date;
  }

  // Address
  if (profileData.address !== undefined) {
    if (typeof profileData.address !== "string") {
      throw new Error("Invalid address.");
    }

    updateData.address = profileData.address.trim();
  }

  // Profile Image
  if (profileData.image !== undefined) {
    if (
      profileData.image !== null &&
      typeof profileData.image !== "string"
    ) {
      throw new Error("Invalid profile image.");
    }

    updateData.image = profileData.image;
  }

  // Check Empty Update
  if (Object.keys(updateData).length === 0) {
    throw new Error("No valid profile information provided.");
  }

  // Update Database
  const updatedUser = await updateUserById(userId, updateData);

  if (!updatedUser) {
    throw new Error("User not found.");
  }

  return updatedUser;
};

// Register Activity Coordinator
export const registerCoordinator = async (coordinatorData) => {
  const { name, temporaryPassword } = coordinatorData || {};

  if (typeof name !== "string" || !name.trim()) {
    throw new Error("Name is required.");
  }

  if (
    typeof temporaryPassword !== "string" ||
    temporaryPassword.length < 8
  ) {
    throw new Error(
      "Temporary password must be at least 8 characters."
    );
  }

  // Generate Coordinator Login Email
  const { loginEmail } = await generateCoordinatorCredentials();

  // Create Better Auth User
  const newUser = await auth.api.createUser({
    body: {
      name: name.trim(),
      email: loginEmail,
      password: temporaryPassword,
      role: "user",
      data: {
        userRole: "ACTIVITY_COORDINATOR",
      },
    },
  });

  const createdUser = newUser?.user;

  if (!createdUser?.id) {
    throw new Error(
      "Coordinator login account could not be created."
    );
  }

  return {
    name: name.trim(),
    loginEmail,
    userId: createdUser.id,
  };
};
