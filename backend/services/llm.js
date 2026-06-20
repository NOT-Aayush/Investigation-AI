const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const LLM_MODEL = process.env.OLLAMA_CHAT_MODEL || "llama3";
const LLM_TIMEOUT_MS = parseInt(process.env.LLM_TIMEOUT_MS || "120000", 10);

export const askLlama = async (prompt) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

    try {
        const response = await fetch(`${OLLAMA_URL}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: LLM_MODEL,
                messages: [{ role: "user", content: prompt }],
                stream: false,
            }),
            signal: controller.signal,
        });

        if (!response.ok) {
            const body = await response.text().catch(() => "");
            throw new Error(
                `Ollama responded ${response.status} ${response.statusText}: ${body.slice(0, 200)}`
            );
        }

        const data = await response.json();
        return data?.message?.content || "";
    } finally {
        clearTimeout(timer);
    }
};
