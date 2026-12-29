import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME;

if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from environment variables.");
}

if (!DB_NAME) {
    throw new Error("DB_NAME is missing from environment variables.");
}

const client = new MongoClient(MONGODB_URI);

const db = client.db(DB_NAME);

let connectionPromise = null;

const connectDB = async () => {
    if (connectionPromise) {
        return connectionPromise;
    }

    connectionPromise = client
        .connect()
        .then(() => {
            console.log("MongoDB connected successfully!");
            return db;
        })
        .catch((error) => {
            connectionPromise = null;

            console.error("MongoDB connection failed:", error.message);
            throw error;
        });

    return connectionPromise;
};

const getDB = () => db;

export { connectDB, getDB, client, db };