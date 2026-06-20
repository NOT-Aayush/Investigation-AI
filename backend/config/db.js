import pkg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pkg;

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST || "localhost",
    database: process.env.DB_NAME || process.env.DB,
    password: process.env.DB_PASSWORD || process.env.PASS,
    port: parseInt(process.env.DB_PORT || process.env.DBPORT || "5432", 10),
});

// Without an error listener, an idle-client error crashes the whole process.
pool.on("error", (err) => {
    console.error("Unexpected error on idle PG client:", err);
});

export default pool;
