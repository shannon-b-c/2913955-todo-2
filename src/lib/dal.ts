import { getDb } from "./db";
import { runMigrations } from "./migrate";
import { randomUUID } from "crypto";

runMigrations();

export type TaskStatus = "Todo" | "InProgress" | "Complete";
export type RecurrenceType = "daily" | "weekly" | "monthly" | "custom";

export interface Task {
  id: number;
  title: string;
  description: string;
  due_date: string | null;
  topic: string;
  status: TaskStatus;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  priority: number | null;
  effort_hours: number | null;
  is_overdue?: boolean;
  tags?: Tag[];
  blockers?: number[];
  blocker_details?: { id: number; title: string; status: TaskStatus }[];
  blocks?: number[];
  blocks_details?: { id: number; title: string; status: TaskStatus }[];
  recurrence?: RecurrenceRule | null;
}

export type SortField = "topic" | "status" | "due_date" | "created_at" | "priority";
export type SortDir = "asc" | "desc";

interface ListTasksOptions {
  includeArchived?: boolean;
  sortBy?: SortField;
  sortDir?: SortDir;
  tagIds?: number[];
}

export interface Tag { id: number; name: string; colour: string; }
export interface ActivityEntry { id: number; task_id: number; action: string; field: string | null; old_value: string | null; new_value: string | null; created_at: string; task_title?: string; }
export interface RecurrenceRule { id: number; original_task_id: number; interval_type: RecurrenceType; interval_days: number | null; end_date: string | null; }

export interface SearchResult { task: Task; snippet_title: string; snippet_desc: string; rank: number; }

export interface CompletionPoint { date: string; count: number; }
export interface HeatmapDay { date: string; count: number; }
export interface StreakInfo { current: number; longest: number; }
export interface TopicBreakdown { topic: string; total: number; completed: number; percent: number; }
export interface Stats { completionOverTime: CompletionPoint[]; heatmap: HeatmapDay[]; streak: StreakInfo; topicBreakdown: TopicBreakdown[]; totalTasks: number; completedTasks: number; }

// ─── Helpers ───────────────────────────────────────────────────

function computeOverdue(task: Task): Task {
  if (task.due_date && task.status !== "Complete" && !task.archived_at) {
    const today = new Date().toISOString().split("T")[0];
    task.is_overdue = task.due_date < today;
  } else {
    task.is_overdue = false;
  }
  return task;
}

function logActivity(db: ReturnType<typeof getDb>, taskId: number, action: string, field?: string | null, oldValue?: string | null, newValue?: string | null) {
  db.prepare(`INSERT INTO activity_log (task_id, action, field, old_value, new_value) VALUES (@taskId, @action, @field, @oldValue, @newValue)`)
    .run({ taskId, action, field: field ?? null, oldValue: oldValue != null ? String(oldValue) : null, newValue: newValue != null ? String(newValue) : null });
}

function attachTags(tasks: Task[]): Task[] {
  if (tasks.length === 0) return tasks;
  const db = getDb();
  const ids = tasks.map((t) => t.id);
  const ph = ids.map(() => "?").join(",");
  const rows = db.prepare(`SELECT tt.task_id, t.id, t.name, t.colour FROM task_tags tt JOIN tags t ON t.id = tt.tag_id WHERE tt.task_id IN (${ph})`).all(...ids) as any[];
  const tagMap = new Map<number, Tag[]>();
  for (const r of rows) { if (!tagMap.has(r.task_id)) tagMap.set(r.task_id, []); tagMap.get(r.task_id)!.push({ id: r.id, name: r.name, colour: r.colour }); }
  return tasks.map((t) => ({ ...t, tags: tagMap.get(t.id) || [] }));
}

function attachDependencies(tasks: Task[]): Task[] {
  if (tasks.length === 0) return tasks;
  const db = getDb();
  const ids = tasks.map((t) => t.id);
  const ph = ids.map(() => "?").join(",");
  const blockerRows = db.prepare(`SELECT d.blocked_id, d.blocker_id, t.title, t.status FROM task_dependencies d JOIN tasks t ON t.id = d.blocker_id WHERE d.blocked_id IN (${ph})`).all(...ids) as any[];
  const blockedRows = db.prepare(`SELECT d.blocker_id, d.blocked_id, t.title, t.status FROM task_dependencies d JOIN tasks t ON t.id = d.blocked_id WHERE d.blocker_id IN (${ph})`).all(...ids) as any[];
  const blockerMap = new Map<number, { id: number; title: string; status: TaskStatus }[]>();
  const blockedMap = new Map<number, { id: number; title: string; status: TaskStatus }[]>();
  for (const r of blockerRows) { if (!blockerMap.has(r.blocked_id)) blockerMap.set(r.blocked_id, []); blockerMap.get(r.blocked_id)!.push({ id: r.blocker_id, title: r.title, status: r.status }); }
  for (const r of blockedRows) { if (!blockedMap.has(r.blocker_id)) blockedMap.set(r.blocker_id, []); blockedMap.get(r.blocker_id)!.push({ id: r.blocked_id, title: r.title, status: r.status }); }
  return tasks.map((t) => ({
    ...t,
    blockers: (blockerMap.get(t.id) || []).map(b => b.id),
    blocker_details: blockerMap.get(t.id) || [],
    blocks: (blockedMap.get(t.id) || []).map(b => b.id),
    blocks_details: blockedMap.get(t.id) || [],
  }));
}

function attachRecurrence(tasks: Task[]): Task[] {
  if (tasks.length === 0) return tasks;
  const db = getDb();
  const ids = tasks.map((t) => t.id);
  const ph = ids.map(() => "?").join(",");
  const rows = db.prepare(`SELECT * FROM task_recurrence WHERE original_task_id IN (${ph})`).all(...ids) as RecurrenceRule[];
  const recMap = new Map<number, RecurrenceRule>();
  for (const r of rows) recMap.set(r.original_task_id, r);
  return tasks.map((t) => ({ ...t, recurrence: recMap.get(t.id) || null }));
}

function enrichTasks(rows: Task[]): Task[] {
  return attachRecurrence(attachTags(attachDependencies(rows.map(computeOverdue))));
}

// ─── Recurrence date calculation ───────────────────────────────

function addMonths(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const targetMonth = m - 1 + months;
  const targetYear = y + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  // Days in target month
  const daysInMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, daysInMonth);
  const month = String(normalizedMonth + 1).padStart(2, "0");
  const day = String(clampedDay).padStart(2, "0");
  return `${targetYear}-${month}-${day}`;
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function getNextRecurrenceDate(rule: RecurrenceRule, fromDate: string): string {
  switch (rule.interval_type) {
    case "daily": return addDays(fromDate, 1);
    case "weekly": return addDays(fromDate, 7);
    case "monthly": return addMonths(fromDate, 1);
    case "custom": return addDays(fromDate, rule.interval_days || 1);
  }
}

// ─── Tasks CRUD ────────────────────────────────────────────────

export function listTasks(options: ListTasksOptions = {}): Task[] {
  const { includeArchived = false, sortBy = "created_at", sortDir = "desc", tagIds } = options;
  const db = getDb();
  const validSortFields: SortField[] = ["topic", "status", "due_date", "created_at", "priority"];
  const safeSortBy = validSortFields.includes(sortBy) ? sortBy : "created_at";
  const safeSortDir = sortDir === "asc" ? "ASC" : "DESC";

  let sql = `SELECT DISTINCT t.* FROM tasks t`;
  const conditions: string[] = [];
  const params: any[] = [];

  if (tagIds && tagIds.length > 0) {
    sql += ` JOIN task_tags tt ON tt.task_id = t.id`;
    const ph = tagIds.map(() => "?").join(",");
    conditions.push(`tt.tag_id IN (${ph})`);
    params.push(...tagIds);
  }
  if (!includeArchived) conditions.push(`t.archived_at IS NULL`);
  if (conditions.length > 0) sql += ` WHERE ${conditions.join(" AND ")}`;
  if (tagIds && tagIds.length > 1) { sql += ` GROUP BY t.id HAVING COUNT(DISTINCT tt.tag_id) = ?`; params.push(tagIds.length); }

  // NULLS LAST for priority sort (lower priority number = higher priority)
  if (safeSortBy === "priority") {
    sql += ` ORDER BY CASE WHEN t.priority IS NULL THEN 1 ELSE 0 END, t.priority ${safeSortDir}, t.id DESC`;
  } else {
    sql += ` ORDER BY t.${safeSortBy} ${safeSortDir}, t.id DESC`;
  }

  const rows = db.prepare(sql).all(...params) as Task[];
  return enrichTasks(rows);
}

export function getTask(id: number): Task | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as Task | undefined;
  if (!row) return null;
  return enrichTasks([row])[0];
}

export function createTask(data: { title: string; description?: string; due_date?: string | null; topic?: string; priority?: number | null; effort_hours?: number | null }): Task {
  const db = getDb();
  const runInTx = db.transaction(() => {
    const result = db.prepare(`INSERT INTO tasks (title, description, due_date, topic, status, priority, effort_hours) VALUES (@title, @description, @due_date, @topic, 'Todo', @priority, @effort_hours)`)
      .run({ title: data.title, description: data.description ?? "", due_date: data.due_date ?? null, topic: data.topic ?? "", priority: data.priority ?? null, effort_hours: data.effort_hours ?? null });
    const taskId = Number(result.lastInsertRowid);
    logActivity(db, taskId, "created", null, null, data.title);
    return taskId;
  });
  return getTask(runInTx())!;
}

export function updateTask(id: number, data: { title?: string; description?: string; due_date?: string | null; topic?: string; status?: TaskStatus; priority?: number | null; effort_hours?: number | null }): Task | null {
  const db = getDb();
  const existing = getTask(id);
  if (!existing) return null;
  const fields: string[] = [];
  const values: Record<string, any> = { id };
  const changes: { field: string; old: string | null; new: string | null }[] = [];

  if (data.title !== undefined && data.title !== existing.title) { fields.push("title = @title"); values.title = data.title; changes.push({ field: "title", old: existing.title, new: data.title }); }
  if (data.description !== undefined && data.description !== existing.description) { fields.push("description = @description"); values.description = data.description; changes.push({ field: "description", old: existing.description, new: data.description }); }
  if (data.due_date !== undefined && data.due_date !== existing.due_date) { fields.push("due_date = @due_date"); values.due_date = data.due_date; changes.push({ field: "due_date", old: existing.due_date, new: data.due_date }); }
  if (data.topic !== undefined && data.topic !== existing.topic) { fields.push("topic = @topic"); values.topic = data.topic; changes.push({ field: "topic", old: existing.topic, new: data.topic }); }
  if (data.status !== undefined && data.status !== existing.status) { fields.push("status = @status"); values.status = data.status; changes.push({ field: "status", old: existing.status, new: data.status }); }
  if (data.priority !== undefined && data.priority !== existing.priority) { fields.push("priority = @priority"); values.priority = data.priority; changes.push({ field: "priority", old: existing.priority != null ? String(existing.priority) : null, new: data.priority != null ? String(data.priority) : null }); }
  if (data.effort_hours !== undefined && data.effort_hours !== existing.effort_hours) { fields.push("effort_hours = @effort_hours"); values.effort_hours = data.effort_hours; changes.push({ field: "effort_hours", old: existing.effort_hours != null ? String(existing.effort_hours) : null, new: data.effort_hours != null ? String(data.effort_hours) : null }); }

  if (fields.length === 0) return existing;
  fields.push("updated_at = datetime('now')");

  const runInTx = db.transaction(() => {
    db.prepare(`UPDATE tasks SET ${fields.join(", ")} WHERE id = @id`).run(values);
    for (const c of changes) {
      logActivity(db, id, c.field === "status" ? "status_changed" : "edited", c.field, c.old, c.new);
    }

    // Recurrence: when completing a recurring task, spawn next instance
    if (data.status === "Complete" && existing.due_date && existing.recurrence) {
      const rule = existing.recurrence;
      const nextDate = getNextRecurrenceDate(rule, existing.due_date);

      // Check end_date
      if (!rule.end_date || nextDate <= rule.end_date) {
        const nextTitle = existing.title;
        const result = db.prepare(`INSERT INTO tasks (title, description, due_date, topic, status, priority, effort_hours) VALUES (?, ?, ?, ?, 'Todo', ?, ?)`)
          .run(nextTitle, existing.description, nextDate, existing.topic, existing.priority, existing.effort_hours);
        const nextId = Number(result.lastInsertRowid);

        // Link via series
        const seriesRow = db.prepare("SELECT series_id FROM recurrence_series WHERE task_id = ?").get(id) as { series_id: string } | undefined;
        const seriesId = seriesRow?.series_id || randomUUID();
        const lastInstance = db.prepare("SELECT MAX(instance_number) as n FROM recurrence_series WHERE series_id = ?").get(seriesId) as { n: number | null };
        const nextInstance = (lastInstance?.n || 0) + 1;

        db.prepare("INSERT INTO recurrence_series (series_id, task_id, instance_number) VALUES (?, ?, ?)").run(seriesId, nextId, nextInstance);
        logActivity(db, nextId, "created", null, null, `${nextTitle} (recurring #${nextInstance})`);
      }
    }
  });

  runInTx();
  return getTask(id);
}

export function archiveTask(id: number): Task | null {
  const db = getDb();
  const existing = getTask(id);
  if (!existing || existing.archived_at) return existing;
  db.transaction(() => {
    db.prepare("UPDATE tasks SET archived_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(id);
    logActivity(db, id, "archived", null, null, null);
  })();
  return getTask(id);
}

export function unarchiveTask(id: number): Task | null {
  const db = getDb();
  const existing = getTask(id);
  if (!existing || !existing.archived_at) return existing;
  db.transaction(() => {
    db.prepare("UPDATE tasks SET archived_at = NULL, updated_at = datetime('now') WHERE id = ?").run(id);
    logActivity(db, id, "unarchived", null, null, null);
  })();
  return getTask(id);
}

export function changeStatus(id: number, status: TaskStatus): Task | null {
  return updateTask(id, { status });
}

// ─── Recurrence CRUD ───────────────────────────────────────────

export function setRecurrence(taskId: number, intervalType: RecurrenceType, intervalDays?: number, endDate?: string | null): RecurrenceRule {
  const db = getDb();
  // Upsert: remove existing then insert
  db.prepare("DELETE FROM task_recurrence WHERE original_task_id = ?").run(taskId);
  const result = db.prepare("INSERT INTO task_recurrence (original_task_id, interval_type, interval_days, end_date) VALUES (?, ?, ?, ?)")
    .run(taskId, intervalType, intervalDays ?? null, endDate ?? null);

  // Also create series entry for the original task
  const seriesId = randomUUID();
  db.prepare("INSERT OR IGNORE INTO recurrence_series (series_id, task_id, instance_number) VALUES (?, ?, 1)").run(seriesId, taskId);

  return db.prepare("SELECT * FROM task_recurrence WHERE id = ?").get(Number(result.lastInsertRowid)) as RecurrenceRule;
}

export function removeRecurrence(taskId: number): void {
  const db = getDb();
  db.prepare("DELETE FROM task_recurrence WHERE original_task_id = ?").run(taskId);
}

// ─── Tags ──────────────────────────────────────────────────────

export function listTags(): Tag[] { return getDb().prepare("SELECT * FROM tags ORDER BY name ASC").all() as Tag[]; }
export function createTag(name: string, colour: string = "#8b5cf6"): Tag { const r = getDb().prepare("INSERT INTO tags (name, colour) VALUES (?, ?)").run(name.trim(), colour); return getDb().prepare("SELECT * FROM tags WHERE id = ?").get(Number(r.lastInsertRowid)) as Tag; }
export function renameTag(id: number, newName: string): Tag | null { const db = getDb(); if (!db.prepare("SELECT * FROM tags WHERE id = ?").get(id)) return null; db.prepare("UPDATE tags SET name = ? WHERE id = ?").run(newName.trim(), id); return db.prepare("SELECT * FROM tags WHERE id = ?").get(id) as Tag; }
export function colourTag(id: number, colour: string): Tag | null { getDb().prepare("UPDATE tags SET colour = ? WHERE id = ?").run(colour, id); return getDb().prepare("SELECT * FROM tags WHERE id = ?").get(id) as Tag | null; }
export function deleteTag(id: number): void { getDb().prepare("DELETE FROM tags WHERE id = ?").run(id); }
export function addTagToTask(taskId: number, tagId: number): void { getDb().prepare("INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)").run(taskId, tagId); }
export function removeTagFromTask(taskId: number, tagId: number): void { getDb().prepare("DELETE FROM task_tags WHERE task_id = ? AND tag_id = ?").run(taskId, tagId); }
export function getTaskTags(taskId: number): Tag[] { return getDb().prepare(`SELECT t.* FROM tags t JOIN task_tags tt ON tt.tag_id = t.id WHERE tt.task_id = ?`).all(taskId) as Tag[]; }

// ─── Dependencies ──────────────────────────────────────────────

function detectCycle(blockerId: number, blockedId: number): number[] | null {
  const db = getDb();
  const visited = new Set<number>();
  const path: number[] = [];
  function dfs(current: number): boolean {
    if (current === blockerId) return true;
    if (visited.has(current)) return false;
    visited.add(current);
    path.push(current);
    const nextRows = db.prepare("SELECT blocked_id FROM task_dependencies WHERE blocker_id = ?").all(current) as { blocked_id: number }[];
    for (const row of nextRows) { if (dfs(row.blocked_id)) return true; }
    path.pop();
    return false;
  }
  if (dfs(blockedId)) return [blockerId, ...path, blockerId];
  return null;
}

export function addDependency(blockerId: number, blockedId: number): { ok: true } | { ok: false; cycle: number[] } {
  if (blockerId === blockedId) return { ok: false, cycle: [blockerId, blockerId] };
  const cycle = detectCycle(blockerId, blockedId);
  if (cycle) return { ok: false, cycle };
  getDb().prepare("INSERT OR IGNORE INTO task_dependencies (blocker_id, blocked_id) VALUES (?, ?)").run(blockerId, blockedId);
  logActivity(getDb(), blockedId, "dependency_added", null, null, String(blockerId));
  return { ok: true };
}

export function removeDependency(blockerId: number, blockedId: number): void { getDb().prepare("DELETE FROM task_dependencies WHERE blocker_id = ? AND blocked_id = ?").run(blockerId, blockedId); logActivity(getDb(), blockedId, "dependency_removed", null, String(blockerId), null); }
export function getBlockers(taskId: number): Task[] { return (getDb().prepare(`SELECT t.* FROM tasks t JOIN task_dependencies d ON d.blocker_id = t.id WHERE d.blocked_id = ?`).all(taskId) as Task[]).map(computeOverdue); }
export function getBlockedBy(taskId: number): Task[] { return (getDb().prepare(`SELECT t.* FROM tasks t JOIN task_dependencies d ON d.blocked_id = t.id WHERE d.blocker_id = ?`).all(taskId) as Task[]).map(computeOverdue); }
export function isBlocked(taskId: number): boolean { return (getDb().prepare(`SELECT COUNT(*) as cnt FROM task_dependencies d JOIN tasks t ON t.id = d.blocker_id WHERE d.blocked_id = ? AND t.status != 'Complete'`).get(taskId) as { cnt: number }).cnt > 0; }

// ─── Activity Log ──────────────────────────────────────────────

export function getActivityLog(limit: number = 100): ActivityEntry[] { return getDb().prepare(`SELECT a.*, t.title as task_title FROM activity_log a LEFT JOIN tasks t ON t.id = a.task_id ORDER BY a.created_at DESC, a.id DESC LIMIT ?`).all(limit) as ActivityEntry[]; }
export function getTaskHistory(taskId: number): ActivityEntry[] { return getDb().prepare(`SELECT a.*, t.title as task_title FROM activity_log a LEFT JOIN tasks t ON t.id = a.task_id WHERE a.task_id = ? ORDER BY a.created_at ASC, a.id ASC`).all(taskId) as ActivityEntry[]; }

// ─── Full-text Search ──────────────────────────────────────────

export function searchTasks(query: string, limit: number = 50): SearchResult[] {
  if (!query.trim()) return [];
  const db = getDb();

  // Escape special FTS5 characters and add prefix matching
  const safeQuery = query.replace(/['"]/g, "").trim();
  if (!safeQuery) return [];

  try {
    const rows = db.prepare(`
      SELECT t.*,
        snippet(tasks_fts, 0, '<mark>', '</mark>', '...', 20) as snippet_title,
        snippet(tasks_fts, 1, '<mark>', '</mark>', '...', 30) as snippet_desc,
        rank
      FROM tasks_fts
      JOIN tasks t ON t.id = tasks_fts.rowid
      WHERE tasks_fts MATCH ?
      AND t.archived_at IS NULL
      ORDER BY rank
      LIMIT ?
    `).all(safeQuery, limit) as any[];

    return rows.map((r) => ({
      task: computeOverdue(r as Task),
      snippet_title: r.snippet_title || r.title,
      snippet_desc: r.snippet_desc || "",
      rank: r.rank,
    }));
  } catch {
    // If query syntax is invalid, return empty
    return [];
  }
}

// ─── Statistics ────────────────────────────────────────────────

export function getStats(): Stats {
  const db = getDb();
  const totalRow = db.prepare("SELECT COUNT(*) as cnt FROM tasks WHERE archived_at IS NULL").get() as { cnt: number };
  const completedRow = db.prepare("SELECT COUNT(*) as cnt FROM tasks WHERE status = 'Complete' AND archived_at IS NULL").get() as { cnt: number };
  const completionOverTime = db.prepare(`SELECT DATE(updated_at) as date, COUNT(*) as count FROM tasks WHERE status = 'Complete' GROUP BY DATE(updated_at) ORDER BY date ASC`).all() as CompletionPoint[];
  const heatmap = db.prepare(`SELECT DATE(created_at) as date, COUNT(*) as count FROM activity_log WHERE action IN ('status_changed', 'created') GROUP BY DATE(created_at) ORDER BY date DESC LIMIT 90`).all() as HeatmapDay[];

  const completionDates = db.prepare(`SELECT DISTINCT DATE(updated_at) as date FROM tasks WHERE status = 'Complete' ORDER BY date DESC`).all() as { date: string }[];
  let current = 0, longest = 0, streak = 0;
  const today = new Date().toISOString().split("T")[0];
  if (completionDates.length > 0) {
    let checkDate = new Date(today);
    for (let i = 0; i < completionDates.length; i++) {
      const dateStr = checkDate.toISOString().split("T")[0];
      if (completionDates[i]?.date === dateStr) { current++; checkDate.setDate(checkDate.getDate() - 1); }
      else if (i === 0) { checkDate.setDate(checkDate.getDate() - 1); if (completionDates[i]?.date === checkDate.toISOString().split("T")[0]) { current++; checkDate.setDate(checkDate.getDate() - 1); } else break; }
      else break;
    }
    streak = 1;
    for (let i = 1; i < completionDates.length; i++) {
      const prev = new Date(completionDates[i - 1].date); const curr = new Date(completionDates[i].date);
      if (Math.round((prev.getTime() - curr.getTime()) / 86400000) === 1) streak++;
      else { longest = Math.max(longest, streak); streak = 1; }
    }
    longest = Math.max(longest, streak);
  }

  const topicBreakdown = (db.prepare(`SELECT topic, COUNT(*) as total, SUM(CASE WHEN status = 'Complete' THEN 1 ELSE 0 END) as completed FROM tasks WHERE archived_at IS NULL AND topic != '' GROUP BY topic ORDER BY total DESC`).all() as { topic: string; total: number; completed: number }[])
    .map((t) => ({ ...t, percent: t.total > 0 ? Math.round((t.completed / t.total) * 100) : 0 }));

  return { completionOverTime, heatmap, streak: { current, longest }, topicBreakdown, totalTasks: totalRow.cnt, completedTasks: completedRow.cnt };
}
