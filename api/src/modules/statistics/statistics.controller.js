import {
    getStatistics,
    getPublicStatistics,
} from "./statistics.model.js";

// Public Homepage Statistics
export const getPublicStatisticsController = async (req, res) => {
    try {
        const statistics = await getPublicStatistics();

        res.status(200).json({
            success: true,
            data: statistics,
        });
    } catch (error) {
        console.error("Get Public Statistics Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch public statistics.",
        });
    }
};

// Admin Dashboard Statistics
export const getStatisticsController = async (req, res) => {
    try {
        const statistics = await getStatistics();

        res.status(200).json({
            success: true,
            data: statistics,
        });
    } catch (error) {
        console.error("Get Statistics Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch statistics.",
        });
    }
};