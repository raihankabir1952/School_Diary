import {
    createRoutineRecord,
    getRoutinesList,
    getRoutineDetails,
    updateRoutineRecord,
    deleteRoutineRecord,
    getStudentRoutine,
} from "./routine.service.js";

// Create routine
export const createRoutineController = async (req, res) => {
    try {
        const result = await createRoutineRecord(req.body);

        res.status(201).json({
            success: true,
            message: "Routine created successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to create routine.",
        });
    }
};

// Get all routines
export const getRoutinesController = async (req, res) => {
    try {
        const result = await getRoutinesList(req.query);

        res.status(200).json({
            success: true,
            message: "Routines retrieved successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to retrieve routines.",
        });
    }
};

// Get routine details
export const getRoutineDetailsController = async (req, res) => {
    try {
        const { routineId } = req.params;

        const result = await getRoutineDetails(routineId);

        res.status(200).json({
            success: true,
            message: "Routine retrieved successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to retrieve routine.",
        });
    }
};

// Update routine
export const updateRoutineController = async (req, res) => {
    try {
        const { routineId } = req.params;

        const result = await updateRoutineRecord(routineId, req.body);

        res.status(200).json({
            success: true,
            message: "Routine updated successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to update routine.",
        });
    }
};

// Delete routine
export const deleteRoutineController = async (req, res) => {
    try {
        const { routineId } = req.params;

        await deleteRoutineRecord(routineId);

        res.status(200).json({
            success: true,
            message: "Routine deleted successfully.",
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to delete routine.",
        });
    }
};

// Get logged-in student's routine
export const getStudentRoutineController = async (req, res) => {
    try {
        const result = await getStudentRoutine(req.user.id);

        res.status(200).json({
            success: true,
            message: "Student routine retrieved successfully.",
            data: result,
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to retrieve student routine.",
        });
    }
};