
import express from "express";
import { getStatisticsController } from "./statistics.controller.js";

const router = express.Router();

// Public Statistics
router.get("/", getStatisticsController);

export default router;
