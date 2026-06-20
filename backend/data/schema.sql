CREATE TABLE IF NOT EXISTS investigations (
    id SERIAL PRIMARY KEY,
    prompt TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS entities (
    id SERIAL PRIMARY KEY,
    type VARCHAR(50),
    value TEXT,
    investigation_id INTEGER REFERENCES investigations(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS entities_value_lower_idx
    ON entities (LOWER(value));

CREATE INDEX IF NOT EXISTS entities_investigation_idx
    ON entities (investigation_id);
