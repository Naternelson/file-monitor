export const schemaSQL = `
PRAGMA journal_mode=WAL;

CREATE TABLE IF NOT EXISTS files (
    hash TEXT PRIMARY KEY, 
    event_type TEXT, 
    source_root TEXT, 
    first_seen_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL,
    first_seen_path TEXT NOT NULL, 
    last_seen_path TEXT NOT NULL, 
    file_mtime_ms INTEGER, 
    row_count INTEGER, 
    parse_status TEXT NOT NULL, 
    error TEXT
); 

CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_hash TEXT NOT NULL,
    event_type TEXT NOT NULL, 
    source_root TEXT NOT NULL, 
    row_index INTEGER NOT NULL, 
    raw_line TEXT, 
    ingested_at TEXT NOT NULL, 
    FOREIGN KEY (file_hash) REFERENCES files(hash)
);

CREATE INDEX IF NOT EXISTS idx_events_type_time ON events(event_type, ingested_at);
CREATE INDEX IF NOT EXISTS idx_events_filehash ON events(file_hash);
`;
