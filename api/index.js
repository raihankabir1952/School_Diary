import app from "./src/app.js";
import { initializeApp } from "./src/config/initialize.js";

export default async function handler(req, res) {
    try {
        await initializeApp();

        return app(req, res);
    } catch (error) {
        console.error("Vercel API initialization failed:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}