import fs from "fs/promises";
import { ocrImage } from "./ocr.js";

export const processImage = async (file) => {
    try {
        const buffer = await fs.readFile(file.path);
        const text = await ocrImage(buffer.toString("base64"));
        return text || "";
    } catch (error) {
        console.warn(`Image OCR failed for ${file.originalname}:`, error.message);
        return "";
    }
};
