/**
 * Trim seeded data to ~100 demo-quality tasks showcasing all features.
 * Run: npx tsx scripts/demo-trim.ts
 */
import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "todo.db");
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

const totalBefore = (db.prepare("SELECT COUNT(*) as c FROM tasks").get() as any).c;
const activeBefore = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE archived_at IS NULL").get() as any).c;

// Pick a curated set of ~100 task IDs to keep active
// Strategy: keep tasks with varied features

// 1. All tasks that have dependencies (to show blocker/blocks popover)
const depTasks = db.prepare(`
  SELECT DISTINCT t.id FROM tasks t
  JOIN task_dependencies d ON d.blocker_id = t.id OR d.blocked_id = t.id
  WHERE t.archived_at IS NULL
`).all() as { id: number }[];

// 2. All tasks with recurrence
const recTasks = db.prepare(`
  SELECT DISTINCT t.id FROM tasks t
  JOIN task_recurrence r ON r.original_task_id = t.id
  WHERE t.archived_at IS NULL
`).all() as { id: number }[];

// 3. Some overdue tasks (past due_date, not Complete)
const overdueTasks = db.prepare(`
  SELECT id FROM tasks
  WHERE due_date < date('now') AND status != 'Complete' AND archived_at IS NULL
  ORDER BY due_date ASC LIMIT 10
`).all() as { id: number }[];

// 4. Some InProgress tasks
const wipTasks = db.prepare(`
  SELECT id FROM tasks WHERE status = 'InProgress' AND archived_at IS NULL
  ORDER BY RANDOM() LIMIT 15
`).all() as { id: number }[];

// 5. Some Complete tasks
const doneTasks = db.prepare(`
  SELECT id FROM tasks WHERE status = 'Complete' AND archived_at IS NULL
  ORDER BY RANDOM() LIMIT 15
`).all() as { id: number }[];

// 6. Tasks with each priority level
const p0Tasks = db.prepare(`SELECT id FROM tasks WHERE priority = 0 AND archived_at IS NULL ORDER BY RANDOM() LIMIT 5`).all() as { id: number }[];
const p1Tasks = db.prepare(`SELECT id FROM tasks WHERE priority = 1 AND archived_at IS NULL ORDER BY RANDOM() LIMIT 5`).all() as { id: number }[];
const p2Tasks = db.prepare(`SELECT id FROM tasks WHERE priority = 2 AND archived_at IS NULL ORDER BY RANDOM() LIMIT 5`).all() as { id: number }[];
const p3Tasks = db.prepare(`SELECT id FROM tasks WHERE priority = 3 AND archived_at IS NULL ORDER BY RANDOM() LIMIT 5`).all() as { id: number }[];

// 7. Fill with some general Todo tasks across topics
const fillerTasks = db.prepare(`
  SELECT id FROM tasks
  WHERE status = 'Todo' AND archived_at IS NULL
  ORDER BY RANDOM() LIMIT 40
`).all() as { id: number }[];

// Merge all IDs into a set
const keepIds = new Set<number>();
for (const group of [depTasks, recTasks, overdueTasks, wipTasks, doneTasks, p0Tasks, p1Tasks, p2Tasks, p3Tasks, fillerTasks]) {
  for (const { id } of group) keepIds.add(id);
}

console.log(`Keeping ${keepIds.size} tasks active (target ~100)`);

// Archive everything else
const allActive = db.prepare("SELECT id FROM tasks WHERE archived_at IS NULL").all() as { id: number }[];
const archiveIds = allActive.filter(({ id }) => !keepIds.has(id)).map(({ id }) => id);

const archiveStmt = db.prepare("UPDATE tasks SET archived_at = datetime('now'), updated_at = datetime('now') WHERE id = ?");
const archiveAll = db.transaction(() => {
  for (const id of archiveIds) {
    archiveStmt.run(id);
  }
});
archiveAll();

const activeAfter = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE archived_at IS NULL").get() as any).c;
const archivedAfter = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE archived_at IS NOT NULL").get() as any).c;

// Summary
const statusBreakdown = db.prepare(`
  SELECT status, COUNT(*) as cnt FROM tasks WHERE archived_at IS NULL GROUP BY status
`).all();
const withDeps = (db.prepare(`
  SELECT COUNT(DISTINCT t.id) as c FROM tasks t
  JOIN task_dependencies d ON d.blocker_id = t.id OR d.blocked_id = t.id
  WHERE t.archived_at IS NULL
`).get() as any).c;
const withRec = (db.prepare(`
  SELECT COUNT(DISTINCT t.id) as c FROM tasks t
  JOIN task_recurrence r ON r.original_task_id = t.id
  WHERE t.archived_at IS NULL
`).get() as any).c;
const withTags = (db.prepare(`
  SELECT COUNT(DISTINCT tt.task_id) as c FROM task_tags tt
  JOIN tasks t ON t.id = tt.task_id WHERE t.archived_at IS NULL
`).get() as any).c;
const overdue = (db.prepare(`
  SELECT COUNT(*) as c FROM tasks
  WHERE due_date < date('now') AND status != 'Complete' AND archived_at IS NULL
`).get() as any).c;
const withPriority = (db.prepare(`
  SELECT COUNT(*) as c FROM tasks WHERE priority IS NOT NULL AND archived_at IS NULL
`).get() as any).c;

console.log(`\nBefore: ${activeBefore} active, ${totalBefore - activeBefore} archived`);
console.log(`After:  ${activeAfter} active, ${archivedAfter} archived\n`);
console.log("Active task breakdown:");
for (const row of statusBreakdown as any[]) console.log(`  ${row.status}: ${row.cnt}`);
console.log(`\nFeature coverage:`);
console.log(`  Dependencies: ${withDeps} tasks`);
console.log(`  Recurrence:   ${withRec} tasks`);
console.log(`  Tags:         ${withTags} tasks`);
console.log(`  Overdue:      ${overdue} tasks`);
console.log(`  Priority:     ${withPriority} tasks`);

db.close();
