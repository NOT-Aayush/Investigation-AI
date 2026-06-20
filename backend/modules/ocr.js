const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_OCR_MODEL = process.env.OLLAMA_OCR_MODEL || "glm-ocr";
const OLLAMA_VISION_MODEL = process.env.OLLAMA_VISION_MODEL || "llava";
const ZAI_API_KEY = process.env.ZAI_API_KEY || "";
const ZAI_BASE = process.env.ZAI_BASE || "https://api.z.ai/v1";
const OCR_TIMEOUT_MS = parseInt(process.env.OCR_TIMEOUT_MS || "120000", 10);

const OCR_PROMPT =
    "Extract ALL text from this image. Preserve tables as Markdown. Include every number, ID, and code.";

const withTimeout = async (fn) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OCR_TIMEOUT_MS);
    try {
        return await fn(controller.signal);
    } finally {
        clearTimeout(timer);
    }
};

const ocrViaZai = async (base64Image) => {
    if (!ZAI_API_KEY) return null;
    try {
        return await withTimeout(async (signal) => {
            const response = await fetch(`${ZAI_BASE}/chat/completions`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${ZAI_API_KEY}`,
                },
                body: JSON.stringify({
                    model: "glm-ocr",
                    max_tokens: 2048,
                    messages: [{
                        role: "user",
                        content: [
                            { type: "image_url", image_url: { url: `data:image/png;base64,${base64Image}` } },
                            { type: "text", text: OCR_PROMPT },
                        ],
                    }],
                }),
                signal,
            });
            if (!response.ok) return null;
            const data = await response.json();
            return data.choices?.[0]?.message?.content?.trim() || null;
        });
    } catch (error) {
        console.warn("Z.AI OCR failed:", error.message);
        return null;
    }
};

const ocrViaOllama = async (base64Image, model) => {
    try {
        return await withTimeout(async (signal) => {
            const response = await fetch(`${OLLAMA_URL}/api/generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model,
                    prompt: OCR_PROMPT,
                    images: [base64Image],
                    stream: false,
                }),
                signal,
            });
            if (!response.ok) return null;
            const data = await response.json();
            return (data.response || "").trim() || null;
        });
    } catch (error) {
        console.warn(`Ollama OCR (${model}) failed:`, error.message);
        return null;
    }
};

// Tries Z.AI first (if configured), then Ollama OCR model, then Ollama vision
// model as a last resort. Returns "" if all fail — callers treat that as
// "no text extracted" rather than throwing.
export const ocrImage = async (base64Image) => {
    return (await ocrViaZai(base64Image))
        || (await ocrViaOllama(base64Image, OLLAMA_OCR_MODEL))
        || (await ocrViaOllama(base64Image, OLLAMA_VISION_MODEL))
        || "";
};
