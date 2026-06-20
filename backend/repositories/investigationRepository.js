import pool from "../config/db.js";

export const saveInvestigation = async (prompt) => {
    const result = await pool.query(
        `INSERT INTO investigations(prompt) VALUES($1) RETURNING id`,
        [prompt || ""]
    );
    return result.rows[0].id;
};
