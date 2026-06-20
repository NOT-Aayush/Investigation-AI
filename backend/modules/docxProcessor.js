import fs from "fs/promises";
import mammoth from "mammoth";

export const processDocx = async (file) => {
    try {
        const buffer = await fs.readFile(file.path);
        const result = await mammoth.extractRawText({ buffer });
        return result.value || "";
    } catch (error) {
        console.warn(`DOCX extraction failed for ${file.originalname}:`, error.message);
        return "";
    }
};
