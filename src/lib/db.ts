import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

function getDbPath(): string {
  if (process.env.TODO_DB_PATH) {
    return process.env.TODO_DB_PATH;
  }
  return path.join(process.cwd(), "data", "todo.db");
}

// Singleton database connection
let db: Database.Database | null = null;
let currentPath: string | null = null;

export function getDb(): Database.Database {
  const dbPath = getDbPath();

  // If the path changed (e.g. in tests), close the old connection
  if (db && currentPath !== dbPath) {
    db.close();
    db = null;
  }

  if (!db) {
    // Ensure data directory exists
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    currentPath = dbPath;
  }
  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
    currentPath = null;
  }
}

/** Reset the singleton (for tests only) */
export function resetDb(): void {
  closeDb();
}
