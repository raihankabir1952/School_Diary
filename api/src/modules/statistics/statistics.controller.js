
import { getStatistics } from "./statistics.model.js";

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
            message: "Failed to fetch dashboard statistics.",
        });
    }
};
