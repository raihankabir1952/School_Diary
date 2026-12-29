
import { getDB } from "../../config/db.js";
import {
  generateLeaveId,
  LEAVE_STATUS,
} from "./leave.model.js";

const leaveCollection = () => getDB().collection("leaves");

export const createLeave = async (leaveData) => {
  const leave = {
    leaveId: await generateLeaveId(),
    ...leaveData,
    status: LEAVE_STATUS.PENDING,
    rejectionReason: "",
    reviewedBy: null,
    reviewedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await leaveCollection().insertOne(leave);

  return leave;
};

export const getMyLeaves = async (applicantId) => {
  return await leaveCollection()
    .find({ applicantId })
    .sort({ createdAt: -1 })
    .toArray();
};

export const getAllLeaves = async (filters = {}) => {
  const query = {};

  if (filters.status) {
    query.status = filters.status;
  }

  return await leaveCollection()
    .find(query)
    .sort({ createdAt: -1 })
    .toArray();
};

export const getLeaveById = async (leaveId) => {
  return await leaveCollection().findOne({ leaveId });
};

export const reviewLeave = async (
  leaveId,
  reviewData
) => {
  const result = await leaveCollection().findOneAndUpdate(
    {
      leaveId,
      status: LEAVE_STATUS.PENDING,
    },
    {
      $set: {
        status: reviewData.status,
        rejectionReason: reviewData.rejectionReason || "",
        reviewedBy: reviewData.reviewedBy,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  return result?.value ?? result ?? null;
};
