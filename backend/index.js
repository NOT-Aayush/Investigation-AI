import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import errorHandler from "./middleware/errorHandler.js";
import uRouter from "./routes/userRoutes.js";
import pool from "./config/db.js";
import { createDb } from "./data/createDb.js";

dotenv.config();

const app = express();
const port = parseInt(process.env.PORT || "8005", 10);

// Middleware
app.use(express.json({ limit: "1mb" }));
app.use(cors());

// Health check — useful for the frontend / uptime probes
app.get("/health", (req, res) => res.json({ status: "ok" }));

// Routes
app.use("/user", uRouter);

// Error handling — must be registered last
app.use(errorHandler);

// Boot: fail loudly if the database isn't ready.
const start = async () => {
    try {
        await createDb();
    } catch (err) {
        console.error("Failed to initialize database:", err);
        process.exit(1);
    }

    const server = app.listen(port, () => {
        console.log(`Backend listening on port ${port}`);
    });

    const shutdown = async (signal) => {
        console.log(`\nReceived ${signal}, shutting down...`);
        server.close(async () => {
            try {
                await pool.end();
            } catch (err) {
                console.warn("Error closing pool:", err.message);
            }
            process.exit(0);
        });
        // Force exit if graceful shutdown stalls
        setTimeout(() => process.exit(1), 10_000).unref();
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
};

process.on("unhandledRejection", (reason) => {
    console.error("Unhandled rejection:", reason);
});

start();
