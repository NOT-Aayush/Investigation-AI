import pool from "../config/db.js";

export const saveEntity = async (type, value, investigationId) => {
    await pool.query(
        `INSERT INTO entities(type, value, investigation_id) VALUES($1, $2, $3)`,
        [type, value, investigationId]
    );
};

// Bulk insert — one round-trip instead of N. No-op on empty input.
export const saveEntities = async (entities, investigationId) => {
    if (!Array.isArray(entities) || entities.length === 0) return;

    const values = [];
    const placeholders = entities.map((e, i) => {
        const base = i * 3;
        values.push(e.type, e.value, investigationId);
        return `($${base + 1}, $${base + 2}, $${base + 3})`;
    });

    await pool.query(
        `INSERT INTO entities(type, value, investigation_id) VALUES ${placeholders.join(", ")}`,
        values
    );
};

const STOP_WORDS = new Set([
    "the", "and", "for", "with", "from", "that", "this", "what", "where",
    "when", "who", "how", "why", "are", "was", "were", "has", "have", "had",
    "find", "search", "show", "give", "tell", "any", "all", "some",
]);

const RESULT_LIMIT = 200;

export const searchEntities = async (prompt) => {
    const words = (prompt || "")
        .toLowerCase()
        .split(/\s+/)
        .map((w) => w.replace(/[^\p{L}\p{N}@._-]/gu, ""))
        .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

    // If the prompt has no usable search terms, return the most recent entities
    // rather than crashing on an empty WHERE clause.
    if (words.length === 0) {
        const result = await pool.query(
            `SELECT DISTINCT ON (type, value) *
             FROM entities
             ORDER BY type, value, created_at DESC
             LIMIT $1`,
            [RESULT_LIMIT]
        );
        return result.rows;
    }

    const conditions = words.map((_, index) => `LOWER(value) LIKE $${index + 1}`);
    const values = words.map((w) => `%${w}%`);
    values.push(RESULT_LIMIT);

    const result = await pool.query(
        `SELECT DISTINCT ON (type, value) *
         FROM entities
         WHERE ${conditions.join(" OR ")}
         ORDER BY type, value, created_at DESC
         LIMIT $${values.length}`,
        values
    );
    return result.rows;
};
