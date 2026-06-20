import fs from "fs/promises";
import { fileInvestigation } from "../services/investigationEngine.js";

const handleResponse = (res, status, message, data = null) => {
    res.status(status).json({ status, message, data });
};

const cleanupFiles = async (files = []) => {
    await Promise.all(
        files.map((f) =>
            fs.unlink(f.path).catch((err) =>
                console.warn(`Failed to clean up ${f.path}:`, err.message)
            )
        )
    );
};

export const investigate = async (req, res, next) => {
    const files = req.files || [];
    const prompt = (req.body?.prompt || "").trim();

    if (!prompt && files.length === 0) {
        return handleResponse(
            res,
            400,
            "Provide a prompt or upload at least one file."
        );
    }

    try {
        const result = await fileInvestigation(files, prompt);
        return handleResponse(res, 200, "Filed investigation", result);
    } catch (error) {
        return next(error);
    } finally {
        await cleanupFiles(files);
    }
};
