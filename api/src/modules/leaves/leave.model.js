
import { getDB } from "../../config/db.js";

const LEAVE_COLLECTION = "leaves";
const COUNTER_COLLECTION = "counters";

const leaveCollection = () => getDB().collection(LEAVE_COLLECTION);
const counterCollection = () => getDB().collection(COUNTER_COLLECTION);

export const LEAVE_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
};

export const LEAVE_TYPES = {
  CASUAL: "CASUAL",
  SICK: "SICK",
  EMERGENCY: "EMERGENCY",
  OTHER: "OTHER",
};

export const generateLeaveId = async () => {
  const result = await counterCollection().findOneAndUpdate(
    { _id: "leaveId" },
    { $inc: { sequence: 1 } },
    { upsert: true, returnDocument: "after" }
  );

  const sequence = result.sequence;

  return `LEV-${String(sequence).padStart(3, "0")}`;
};

export const createLeaveIndexes = async () => {
  await leaveCollection().createIndex({ leaveId: 1 }, { unique: true });
  await leaveCollection().createIndex({ applicantId: 1 });
  await leaveCollection().createIndex({ status: 1 });
  await leaveCollection().createIndex({ createdAt: -1 });
};
