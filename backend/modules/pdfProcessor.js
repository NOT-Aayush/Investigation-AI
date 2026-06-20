import fs from "fs/promises";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { ocrImage } from "./ocr.js";

const MAX_OCR_PAGES = parseInt(process.env.PDF_MAX_OCR_PAGES || "10", 10);

export const processPdf = async (file) => {
    const buffer = await fs.readFile(file.path);

    let rawText = "";
    try {
        const parsed = await pdfParse(buffer);
        rawText = parsed.text || "";
    } catch (error) {
        console.warn(`pdf-parse failed for ${file.originalname}:`, error.message);
    }

    // If text extraction returned almost nothing, the PDF is likely scanned
    // (image-only pages) — fall back to OCR on rendered page images.
    const looksScanned = rawText.trim().length < 20;
    if (!looksScanned) {
        return rawText;
    }

    const imgTexts = [];
    try {
        const { pdf } = await import("pdf-to-img");
        const doc = await pdf(buffer, { scale: 2 });
        let pageNum = 0;
        for await (const pageImg of doc) {
            if (pageNum++ >= MAX_OCR_PAGES) break;
            const ocrText = await ocrImage(pageImg.toString("base64"));
            if (ocrText) imgTexts.push(ocrText);
        }
    } catch (error) {
        console.warn(`OCR fallback unavailable for ${file.originalname}:`, error.message);
    }

    return [rawText, ...imgTexts].filter(Boolean).join("\n\n");
};
