import path from "path";
import { processPdf } from "../modules/pdfProcessor.js";
import { processDocx } from "../modules/docxProcessor.js";
import { processImage } from "../modules/imageProcessor.js";
import { processExcel } from "../modules/excelProcessor.js";
import { extractMetadata } from "../modules/metadataExtractor.js";
import { processText } from "../modules/textProcessor.js";

const HANDLERS = {
    pdf: processPdf,
    docx: processDocx,
    xlsx: processExcel,
    csv: processExcel,
    jpg: processImage,
    jpeg: processImage,
    png: processImage,
    txt: processText,
};

const getExt = (originalname) => {
    // path.extname handles ".tar.gz" → ".gz" but that's fine here.
    // Returns "" for "Makefile", which falls through to the default handler.
    const ext = path.extname(originalname || "").slice(1).toLowerCase();
    return ext;
};

const processOne = async (file) => {
    const ext = getExt(file.originalname);
    const handler = HANDLERS[ext];

    let text = "";
    if (handler) {
        try {
            text = await handler(file);
        } catch (error) {
            console.warn(`Processing failed for ${file.originalname}:`, error.message);
        }
    }

    return {
        filename: file.originalname,
        type: ext || "unknown",
        text: text || "",
        metadata: extractMetadata(file),
    };
};

export const processEvidence = async (files) => {
    if (!Array.isArray(files) || files.length === 0) return [];
    return Promise.all(files.map(processOne));
};
