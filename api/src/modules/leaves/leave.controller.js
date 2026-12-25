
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

// Teacher: Submit leave application
export const createLeaveApplication = async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;

    if (!leaveType || !startDate || !endDate || !reason?.trim()) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    if (!Object.values(LEAVE_TYPES).includes(leaveType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave type.",
      });
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(endDate) ||
      !Number.isFinite(Date.parse(startDate)) ||
      !Number.isFinite(Date.parse(endDate)) ||
      startDate > endDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave dates.",
      });
    }

    const leave = await createLeave({
      applicantId: req.user.id,
      applicantName: req.user.name,
      applicantRole: req.user.userRole,
      leaveType,
      startDate,
      endDate,
      reason: reason.trim(),
    });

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
