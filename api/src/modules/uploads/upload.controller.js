import { uploadImageToImgBB } from "./upload.service.js";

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