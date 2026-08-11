/**
 * Seed script: generates realistic task data.
 * Run: npm run seed
 */
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "todo.db");
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

// Run migrations first
const migrationsDir = path.join(process.cwd(), "migrations");
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`CREATE TABLE IF NOT EXISTS _migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
)`);

const applied = new Set(db.prepare("SELECT name FROM _migrations").all().map((r: any) => r.name));
const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith(".sql")).sort();
for (const file of files) {
  if (!applied.has(file)) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
    db.exec(sql);
    db.prepare("INSERT INTO _migrations (name) VALUES (?)").run(file);
    console.log(`Applied migration: ${file}`);
  }
}

// Clear existing data
db.exec("DELETE FROM task_tags");
db.exec("DELETE FROM task_dependencies");
db.exec("DELETE FROM recurrence_series");
db.exec("DELETE FROM task_recurrence");
db.exec("DELETE FROM activity_log");
db.exec("DELETE FROM tasks");
db.exec("DELETE FROM tags");

const TITLES = [
  "Review pull request for auth module", "Write unit tests for payment handler",
  "Update API documentation", "Fix navigation bug in mobile view",
  "Set up CI/CD pipeline", "Refactor database connection pool",
  "Design new dashboard wireframe", "Research caching strategies",
  "Prepare sprint retrospective notes", "Optimize image loading performance",
  "Implement dark mode toggle", "Review security audit findings",
  "Write migration script for user data", "Set up monitoring alerts",
  "Document onboarding process", "Fix timezone handling in reports",
  "Add keyboard shortcuts", "Implement search autocomplete",
  "Review accessibility compliance", "Update dependency versions",
  "Create data export feature", "Debug memory leak in worker",
  "Write integration tests for API", "Design email notification templates",
  "Plan database sharding strategy", "Review code style guidelines",
  "Implement file upload validation", "Fix CSS grid layout issues",
  "Add rate limiting to endpoints", "Write performance benchmarks",
  "Set up staging environment", "Review error handling patterns",
  "Implement WebSocket reconnection", "Add CSV import functionality",
  "Fix race condition in queue", "Design system colour palette",
  "Write deployment runbook", "Implement retry logic for API calls",
  "Review logging configuration", "Add health check endpoint",
  "Implement lazy loading for lists", "Fix form validation edge cases",
  "Write API client library", "Set up log aggregation",
  "Review incident response plan", "Implement feature flags",
  "Add pagination to search results", "Fix date picker timezone bug",
  "Write end-to-end test suite", "Design error page layouts",
];

const DESCRIPTIONS = [
  "Need to ensure edge cases are covered", "High priority — blocking other work",
  "Client requested this for next release", "Technical debt from last sprint",
  "Part of the Q3 roadmap", "Follow up from team meeting",
  "Related to incident #247", "Improvement from retrospective",
  "Dependency for upcoming feature", "Customer-reported issue",
  "", "", "", "", "",
];

const TOPICS = ["Work", "Personal", "Study", "Health", "Finance", "Side Project", ""];
const STATUSES = ["Todo", "Todo", "Todo", "InProgress", "InProgress", "Complete"];
const TAG_NAMES = [
  { name: "urgent", colour: "#ef4444" },
  { name: "frontend", colour: "#3b82f6" },
  { name: "backend", colour: "#10b981" },
  { name: "bug", colour: "#f97316" },
  { name: "feature", colour: "#8b5cf6" },
  { name: "docs", colour: "#06b6d4" },
  { name: "devops", colour: "#ec4899" },
  { name: "testing", colour: "#eab308" },
];

function randomDate(daysBack: number, daysForward: number): string | null {
  if (Math.random() < 0.15) return null;
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack) + Math.floor(Math.random() * daysForward));
  return d.toISOString().split("T")[0];
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const insertTask = db.prepare(`
  INSERT INTO tasks (title, description, due_date, topic, status, archived_at, created_at, updated_at, priority, effort_hours)
  VALUES (@title, @description, @due_date, @topic, @status, @archived_at, @created_at, @updated_at, @priority, @effort_hours)
`);

const insertTag = db.prepare("INSERT INTO tags (name, colour) VALUES (?, ?)");
const insertTaskTag = db.prepare("INSERT INTO task_tags (task_id, tag_id) VALUES (?, ?)");
const insertActivity = db.prepare(`
  INSERT INTO activity_log (task_id, action, field, old_value, new_value, created_at)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const seed = db.transaction(() => {
  // Create tags
  const tagIds: number[] = [];
  for (const tag of TAG_NAMES) {
    const result = insertTag.run(tag.name, tag.colour);
    tagIds.push(Number(result.lastInsertRowid));
  }
  console.log(`Created ${tagIds.length} tags`);

  // Create ~300 tasks
  const taskIds: number[] = [];
  const numTasks = 300;

  for (let i = 0; i < numTasks; i++) {
    const title = pick(TITLES) + (i > TITLES.length ? ` (${i})` : "");
    const status = pick(STATUSES);
    const dueDate = status === "Complete"
      ? randomDate(30, 0)
      : randomDate(5, 30);
    const createdAt = randomDate(60, 0) || new Date().toISOString().split("T")[0];
    const archived = Math.random() < 0.05 ? createdAt : null;

    const result = insertTask.run({
      title,
      description: pick(DESCRIPTIONS),
      due_date: dueDate,
      topic: pick(TOPICS),
      status,
      archived_at: archived,
      priority: Math.random() < 0.4 ? pick([0, 1, 2, 3]) : null,
      effort_hours: Math.random() < 0.5 ? pick([0.5, 1, 2, 4, 8, 16]) : null,
      created_at: createdAt + " 10:00:00",
      updated_at: createdAt + " 10:00:00",
    });

    const taskId = Number(result.lastInsertRowid);
    taskIds.push(taskId);

    // Add 1-3 random tags to ~60% of tasks
    if (Math.random() < 0.6) {
      const numTags = 1 + Math.floor(Math.random() * 2);
      const usedTags = new Set<number>();
      for (let j = 0; j < numTags; j++) {
        const tagId = pick(tagIds);
        if (!usedTags.has(tagId)) {
          insertTaskTag.run(taskId, tagId);
          usedTags.add(tagId);
        }
      }
    }

    // Add activity log entry for creation
    insertActivity.run(taskId, "created", null, null, title, createdAt + " 10:00:00");

    // Add activity for completed tasks
    if (status === "Complete") {
      insertActivity.run(taskId, "status_changed", "status", "Todo", "Complete", createdAt + " 14:00:00");
    }
  }

  // Add some dependencies (~20 pairs, no cycles)
  const depCount = 20;
  for (let i = 0; i < depCount; i++) {
    const blockerIdx = Math.floor(Math.random() * (taskIds.length - 1));
    const blockedIdx = blockerIdx + 1 + Math.floor(Math.random() * Math.min(10, taskIds.length - blockerIdx - 1));
    if (blockedIdx < taskIds.length) {
      try {
        db.prepare("INSERT OR IGNORE INTO task_dependencies (blocker_id, blocked_id) VALUES (?, ?)")
          .run(taskIds[blockerIdx], taskIds[blockedIdx]);
      } catch {}
    }
  }

  // Add some recurring tasks (~10)
  const recTypes: string[] = ["daily", "weekly", "monthly", "custom"];
  for (let i = 0; i < 10 && i < taskIds.length; i++) {
    const rType = pick(recTypes);
    const intervalDays = rType === "custom" ? pick([3, 5, 10, 14]) : null;
    db.prepare("INSERT INTO task_recurrence (original_task_id, interval_type, interval_days) VALUES (?, ?, ?)").run(taskIds[i], rType, intervalDays);
    db.prepare("INSERT INTO recurrence_series (series_id, task_id, instance_number) VALUES (?, ?, 1)").run("series-" + i, taskIds[i]);
  }
  console.log(`Created ${numTasks} tasks with tags, dependencies, recurrence, and activity`);
});

seed();
db.close();
console.log("Seed complete!");
