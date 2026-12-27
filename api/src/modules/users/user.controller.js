import {
  getMyProfile,
  updateMyProfile,
  registerCoordinator,
} from "./user.service.js";

// Get My Profile
export const getProfile = async (req, res) => {
  try {
    const user = await getMyProfile(req.user.id);

    res.status(200).json({
      success: true,
      message: "Profile fetched successfully.",
      data: user,
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      message: error.message,
    });
  }
};

// Update My Profile
export const updateProfile = async (req, res) => {
  try {
    const user = await updateMyProfile(req.user.id, req.body);

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: user,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Register Activity Coordinator
export const createCoordinator = async (req, res) => {
  try {
    const result = await registerCoordinator(req.body);

    res.status(201).json({
      success: true,
      message: "Activity Coordinator registered successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Coordinator registration error:", error.message);

    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
// Remove Profile Image
export const removeProfileImage = async (req, res) => {
  try {
    const user = await updateMyProfile(req.user.id, {
      image: null,
    });

    res.status(200).json({
      success: true,
      message: "Profile image removed successfully.",
      data: user,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};