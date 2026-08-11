import { beforeEach, afterEach } from "vitest";
import { tmpdir } from "os";
import { join } from "path";
import { randomBytes } from "crypto";
import { existsSync, unlinkSync } from "fs";
import { resetDb, closeDb } from "@/lib/db";
import { runMigrations } from "@/lib/migrate";

let testDbPath: string;

beforeEach(() => {
  const id = randomBytes(8).toString("hex");
  testDbPath = join(tmpdir(), `todo-test-${id}.db`);
  process.env.TODO_DB_PATH = testDbPath;

  // Reset the singleton so getDb() opens the new path
  resetDb();

  // Run migrations on the fresh throwaway database
  runMigrations();
});

afterEach(() => {
  closeDb();

  // Clean up temp files
  for (const suffix of ["", "-wal", "-shm"]) {
    const p = testDbPath + suffix;
    if (existsSync(p)) {
      try { unlinkSync(p); } catch {}
    }
  }

  delete process.env.TODO_DB_PATH;
});
