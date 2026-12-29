
import {
  createLeave,
  getMyLeaves,
  getAllLeaves,
  reviewLeave,
} from "./leave.service.js";

import {
  LEAVE_STATUS,
  LEAVE_TYPES,
} from "./leave.model.js";

import { assertParentCanAccessStudent } from "../parents/parent.service.js";
import { getStudentForParent } from "../parents/parent.model.js";
import {
  notifyLeaveReviewed,
  notifyLeaveSubmitted,
} from "../notifications/notification.events.js";

// Shared leave input validation (returns either an error or parsed values)
const parseLeaveInput = (body) => {
  const { leaveType, startDate, endDate, reason, studentId } = body || {};

  if (!leaveType || !startDate || !endDate || !reason?.trim()) {
    return { error: "All fields are required." };
  }

  if (!Object.values(LEAVE_TYPES).includes(leaveType)) {
    return { error: "Invalid leave type." };
  }

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(endDate) ||
    !Number.isFinite(Date.parse(startDate)) ||
    !Number.isFinite(Date.parse(endDate)) ||
    startDate > endDate
  ) {
    return { error: "Invalid leave dates." };
  }

  return {
    values: {
      leaveType,
      startDate,
      endDate,
      reason: reason.trim(),
      studentId,
    },
  };
};

// Teacher: Submit leave application
export const createLeaveApplication = async (req, res) => {
  try {
    const { error, values } = parseLeaveInput(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    const leave = await createLeave({
      applicantId: req.user.id,
      applicantName: req.user.name,
      applicantRole: req.user.userRole,
      leaveType: values.leaveType,
      startDate: values.startDate,
      endDate: values.endDate,
      reason: values.reason,
    });

    await notifyLeaveSubmitted(leave);

    res.status(201).json({
      success: true,
      message: "Leave application submitted successfully.",
      data: leave,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to submit leave application.",
    });
  }
};

// Parent: Submit a leave application for a linked child
export const createParentLeaveApplication = async (req, res) => {
  try {
    const { error, values } = parseLeaveInput(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    if (typeof values.studentId !== "string" || !values.studentId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Student ID is required.",
      });
    }

    // Relationship check — the child must be linked to this parent
    await assertParentCanAccessStudent(req.user.id, values.studentId);

    const student = await getStudentForParent(values.studentId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    const leave = await createLeave({
      applicantId: req.user.id,
      applicantName: req.user.name,
      applicantRole: req.user.userRole,
      childStudentId: student.studentId,
      childName: student.name,
      leaveType: values.leaveType,
      startDate: values.startDate,
      endDate: values.endDate,
      reason: values.reason,
    });

    await notifyLeaveSubmitted(leave);

    res.status(201).json({
      success: true,
      message: "Leave application submitted successfully.",
      data: leave,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: error.status ? error.message : "Failed to submit leave application.",
    });
  }
};

// Teacher: Get own applications
export const getMyLeaveApplications = async (req, res) => {
  try {
    const leaves = await getMyLeaves(req.user.id);

    res.status(200).json({
      success: true,
      message: "Your leave applications retrieved successfully.",
      data: leaves,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve leave applications.",
    });
  }
};

// Parent: Get own applications (submitted for linked children)
export const getMyParentLeaveApplications = async (req, res) => {
  try {
    const leaves = (await getMyLeaves(req.user.id)).filter(
      (leave) => leave.applicantRole === "PARENT"
    );

    res.status(200).json({
      success: true,
      message: "Your leave applications retrieved successfully.",
      data: leaves,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve leave applications.",
    });
  }
};

// Admin: Get all applications
export const getAllLeaveApplications = async (req, res) => {
  try {
    const { status } = req.query;

    if (
      status &&
      !Object.values(LEAVE_STATUS).includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave status.",
      });
    }

    const leaves = await getAllLeaves({ status });

    res.status(200).json({
      success: true,
      message: "Leave applications retrieved successfully.",
      data: leaves,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve leave applications.",
    });
  }
};

// Admin: Approve or reject application
export const reviewLeaveApplication = async (req, res) => {
  try {
    const { leaveId } = req.params;
    const { status, rejectionReason } = req.body;

    if (
      ![LEAVE_STATUS.APPROVED, LEAVE_STATUS.REJECTED].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid review status.",
      });
    }

    if (
      status === LEAVE_STATUS.REJECTED &&
      !rejectionReason?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required.",
      });
    }

    const updated = await reviewLeave(leaveId, {
      status,
      rejectionReason: rejectionReason?.trim() || "",
      reviewedBy: req.user.id,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Leave application not found or already reviewed.",
      });
    }

    await notifyLeaveReviewed(updated);

    res.status(200).json({
      success: true,
      message: `Leave application ${status.toLowerCase()} successfully.`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to review leave application.",
    });
  }
};
