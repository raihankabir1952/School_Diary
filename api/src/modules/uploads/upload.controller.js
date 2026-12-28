
import {
    uploadImageToImgBB,
    generateActivityImage,
} from "./upload.service.js";

export const uploadImageController = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select an image.",
            });
        }

        const image = await uploadImageToImgBB(req.file);

        return res.status(200).json({
            success: true,
            message: "Image uploaded successfully.",
            data: image,
        });
    } catch (error) {
        console.error("Image Upload Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to upload image.",
        });
    }
};

// Generate Activity Image
export const generateActivityImageController = async (req, res) => {
    try {
        const { title, category, description } = req.body;

        if (
            !title?.trim() ||
            !category?.trim() ||
            !description?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Activity title, category and description are required.",
            });
        }

        const allowedCategories = [
            "SPORTS",
            "CULTURAL",
            "ACADEMIC",
            "OTHERS",
        ];

        if (!allowedCategories.includes(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid activity category.",
            });
        }

        if (
            title.length > 150 ||
            description.length > 2000
        ) {
            return res.status(400).json({
                success: false,
                message: "Activity details are too long.",
            });
        }

        const image = await generateActivityImage({
            title: title.trim(),
            category,
            description: description.trim(),
        });

        return res.status(200).json({
            success: true,
            message: "Activity image generated successfully.",
            data: image,
        });
    } catch (error) {
        console.error("AI Activity Image Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to generate activity image.",
        });
    }
};
