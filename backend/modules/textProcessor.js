import fs from "fs/promises";

export const processText = async (file) => {
    try {
        return await fs.readFile(file.path, "utf8");
    } catch (error) {
        console.warn(`Text read failed for ${file.originalname}:`, error.message);
        return "";
    }
};
