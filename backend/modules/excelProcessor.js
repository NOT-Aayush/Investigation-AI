import fs from "fs/promises";
import * as XLSX from "xlsx";

export const processExcel = async (file) => {
    try {
        const buffer = await fs.readFile(file.path);
        const workbook = XLSX.read(buffer, { type: "buffer" });

        return workbook.SheetNames
            .map((sheetName) => {
                const sheet = workbook.Sheets[sheetName];
                const csv = XLSX.utils.sheet_to_csv(sheet);
                return `SHEET: ${sheetName}\n${csv}`;
            })
            .join("\n\n");
    } catch (error) {
        console.warn(`Excel/CSV extraction failed for ${file.originalname}:`, error.message);
        return "";
    }
};
