
import { registerStudent } from "./student.service.js";
import {
  getAllStudents,
  getStudentById,
} from "./student.model.js";

// Register New Student
export const createStudentProfile = async (req, res) => {
  try {
    const result = await registerStudent(req.body);

    res.status(201).json({
      success: true,
      message: "Student registered successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Student registration error:", error.message);

    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Students
export const getStudents = async (req, res) => {
  try {
    const students = await getAllStudents();

    res.status(200).json({
      success: true,
      message: "Students fetched successfully.",
      data: students,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch students.",
    });
  }
};

// Get Student Details
export const getStudentDetails = async (req, res) => {
  try {
    const student = await getStudentById(req.params.studentId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Student fetched successfully.",
      data: student,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch student.",
    });
  }
};
