import dotenv from "dotenv";
import app from "./app.js";
import { initializeApp } from "./config/initialize.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await initializeApp();

        app.listen(PORT, () => {
            console.log(`School Diary API running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();