// Deterministic regex extraction for entity types that don't need an LLM —
// cheap, predictable, and catches things the LLM sometimes misses.

const IP_RE = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
const VIN_RE = /\b[A-HJ-NPR-Z0-9]{17}\b/g; // ISO 3779 — excludes I/O/Q
const PHONE_RE = /\+?\d[\d\s().\-]{7,}\d/g;

const isValidIp = (ip) =>
    ip.split(".").every((octet) => {
        const n = Number(octet);
        return Number.isInteger(n) && n >= 0 && n <= 255;
    });

export const extractRegexEntities = (text) => {
    if (typeof text !== "string" || text.length === 0) {
        return { ips: [], vehicles: [], phones: [] };
    }

    const rawIps = text.match(IP_RE) || [];
    const ips = [...new Set(rawIps.filter(isValidIp))];

    const vins = [...new Set(text.toUpperCase().match(VIN_RE) || [])];

    const ipSet = new Set(rawIps);
    const phones = [...new Set(
        (text.match(PHONE_RE) || [])
            .map((p) => p.trim().replace(/[.\s]+$/, ""))
            .filter((p) => {
                if (ipSet.has(p)) return false;
                const digitCount = p.replace(/\D/g, "").length;
                return digitCount >= 8 && digitCount <= 15;
            })
    )];

    return { ips, vehicles: vins, phones };
};
