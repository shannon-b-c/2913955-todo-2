import { describe, it, expect } from "vitest";
import {
  createTask, getTask, updateTask, changeStatus, listTasks,
  setRecurrence, removeRecurrence, getNextRecurrenceDate,
  searchTasks, archiveTask, getActivityLog,
} from "@/lib/dal";
import type { RecurrenceRule } from "@/lib/dal";


// ─── DS5: Recurrence ──────────────────────────────────────────

describe("Recurrence", () => {
  it("setRecurrence creates a rule attached to a task", () => {
    const task = createTask({ title: "Weekly review", due_date: "2026-08-11" });
    const rule = setRecurrence(task.id, "weekly");

    expect(rule).toBeDefined();
    expect(rule.interval_type).toBe("weekly");
    expect(rule.original_task_id).toBe(task.id);
    expect(rule.end_date).toBeNull();

    // Task should reflect the recurrence
    const fetched = getTask(task.id);
    expect(fetched?.recurrence).toBeDefined();
    expect(fetched?.recurrence?.interval_type).toBe("weekly");
  });

  it("setRecurrence with custom interval stores interval_days", () => {
    const task = createTask({ title: "Custom interval", due_date: "2026-08-11" });
    const rule = setRecurrence(task.id, "custom", 10);

    expect(rule.interval_type).toBe("custom");
    expect(rule.interval_days).toBe(10);
  });

  it("removeRecurrence clears the rule", () => {
    const task = createTask({ title: "Temp recurring", due_date: "2026-08-11" });
    setRecurrence(task.id, "daily");
    removeRecurrence(task.id);

    const fetched = getTask(task.id);
    expect(fetched?.recurrence).toBeNull();
  });

  it("completing a daily recurring task spawns next instance at +1 day", () => {
    const task = createTask({ title: "Daily standup", due_date: "2026-08-11", topic: "Work" });
    setRecurrence(task.id, "daily");

    changeStatus(task.id, "Complete");

    // Should have 2 tasks now: original completed + new instance
    const allTasks = listTasks({ includeArchived: true, sortBy: "created_at", sortDir: "desc" });
    const titles = allTasks.map(t => t.title);
    expect(titles.filter(t => t === "Daily standup")).toHaveLength(2);

    // Original is complete, new is Todo
    const original = getTask(task.id);
    expect(original?.status).toBe("Complete");

    const newInstance = allTasks.find(t => t.title === "Daily standup" && t.status === "Todo");
    expect(newInstance).toBeDefined();
    expect(newInstance!.due_date).toBe("2026-08-12");
    expect(newInstance!.topic).toBe("Work"); // Copied from original
  });

  it("completing a weekly recurring task spawns next instance at +7 days", () => {
    const task = createTask({ title: "Weekly report", due_date: "2026-08-04" });
    setRecurrence(task.id, "weekly");

    changeStatus(task.id, "Complete");

    const allTasks = listTasks({ includeArchived: true, sortBy: "created_at", sortDir: "desc" });
    const newInstance = allTasks.find(t => t.title === "Weekly report" && t.status === "Todo");
    expect(newInstance).toBeDefined();
    expect(newInstance!.due_date).toBe("2026-08-11");
  });

  it("monthly recurrence handles month-end clamping (Jan 31 → Feb 28)", () => {
    const task = createTask({ title: "Monthly review", due_date: "2026-01-31" });
    setRecurrence(task.id, "monthly");

    changeStatus(task.id, "Complete");

    const allTasks = listTasks({ includeArchived: true, sortBy: "created_at", sortDir: "desc" });
    const newInstance = allTasks.find(t => t.title === "Monthly review" && t.status === "Todo");
    expect(newInstance).toBeDefined();
    expect(newInstance!.due_date).toBe("2026-02-28");
  });

  it("custom recurrence uses interval_days", () => {
    const task = createTask({ title: "Custom cycle", due_date: "2026-08-01" });
    setRecurrence(task.id, "custom", 14);

    changeStatus(task.id, "Complete");

    const allTasks = listTasks({ includeArchived: true, sortBy: "created_at", sortDir: "desc" });
    const newInstance = allTasks.find(t => t.title === "Custom cycle" && t.status === "Todo");
    expect(newInstance).toBeDefined();
    expect(newInstance!.due_date).toBe("2026-08-15");
  });

  it("recurrence respects end_date — does not spawn past end", () => {
    const task = createTask({ title: "Ends soon", due_date: "2026-08-11" });
    setRecurrence(task.id, "daily", undefined, "2026-08-11");

    changeStatus(task.id, "Complete");

    // Next date would be 2026-08-12, which is past end_date 2026-08-11
    const allTasks = listTasks({ includeArchived: true, sortBy: "created_at", sortDir: "desc" });
    const instances = allTasks.filter(t => t.title === "Ends soon");
    expect(instances).toHaveLength(1); // Only original, no new spawned
  });

  it("getNextRecurrenceDate computes correctly for all types", () => {
    const dailyRule: RecurrenceRule = { id: 1, original_task_id: 1, interval_type: "daily", interval_days: null, end_date: null };
    expect(getNextRecurrenceDate(dailyRule, "2026-08-11")).toBe("2026-08-12");

    const weeklyRule: RecurrenceRule = { id: 2, original_task_id: 1, interval_type: "weekly", interval_days: null, end_date: null };
    expect(getNextRecurrenceDate(weeklyRule, "2026-08-11")).toBe("2026-08-18");

    const monthlyRule: RecurrenceRule = { id: 3, original_task_id: 1, interval_type: "monthly", interval_days: null, end_date: null };
    expect(getNextRecurrenceDate(monthlyRule, "2026-01-31")).toBe("2026-02-28");

    const customRule: RecurrenceRule = { id: 4, original_task_id: 1, interval_type: "custom", interval_days: 5, end_date: null };
    expect(getNextRecurrenceDate(customRule, "2026-08-11")).toBe("2026-08-16");
  });
});

// ─── DS6: Priority & effort ───────────────────────────────────

describe("Priority and effort", () => {
  it("createTask stores priority and effort_hours", () => {
    const task = createTask({
      title: "Priority task",
      priority: 1,
      effort_hours: 4,
    });

    expect(task.priority).toBe(1);
    expect(task.effort_hours).toBe(4);
  });

  it("createTask defaults priority and effort to null", () => {
    const task = createTask({ title: "No priority" });

    expect(task.priority).toBeNull();
    expect(task.effort_hours).toBeNull();
  });

  it("updateTask changes priority", () => {
    const task = createTask({ title: "Escalate", priority: 3 });
    const updated = updateTask(task.id, { priority: 0 });

    expect(updated!.priority).toBe(0);
  });

  it("listTasks sorts by priority with nulls last", () => {
    createTask({ title: "No priority", priority: null });
    createTask({ title: "Low", priority: 3 });
    createTask({ title: "Critical", priority: 0 });
    createTask({ title: "High", priority: 1 });

    const tasks = listTasks({ sortBy: "priority", sortDir: "asc" });
    const titles = tasks.map(t => t.title);

    expect(titles[0]).toBe("Critical");
    expect(titles[1]).toBe("High");
    expect(titles[2]).toBe("Low");
    // Null priority should be last
    expect(titles[3]).toBe("No priority");
  });

  it("updateTask logs priority change in activity", () => {
    const task = createTask({ title: "Reprioritize", priority: 2 });
    updateTask(task.id, { priority: 0 });

    // Activity log should record the change
    
    const log = getActivityLog(10);
    const entry = log.find((e: any) => e.task_id === task.id && e.field === "priority");
    expect(entry).toBeDefined();
    expect(entry!.old_value).toBe("2");
    expect(entry!.new_value).toBe("0");
  });
});

// ─── IS3: Full-text search ────────────────────────────────────

describe("Full-text search", () => {
  it("finds tasks by title keyword", () => {
    createTask({ title: "Submit report for Q3", description: "Quarterly summary" });
    createTask({ title: "Fix login bug", description: "Users cannot sign in" });
    createTask({ title: "Write quarterly review", description: "Annual performance" });

    const results = searchTasks("report");
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].task.title).toContain("report");
  });

  it("finds tasks by description keyword", () => {
    createTask({ title: "Generic task", description: "Performance optimization for database queries" });
    createTask({ title: "Another task", description: "Unrelated stuff" });

    const results = searchTasks("optimization");
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results.some(r => r.task.title === "Generic task")).toBe(true);
  });

  it("returns snippet with highlighted matches", () => {
    createTask({ title: "Implement search feature", description: "Full-text search with FTS5 for better results" });

    const results = searchTasks("search");
    expect(results.length).toBeGreaterThanOrEqual(1);
    // Snippet should contain <mark> tags around the matched term
    expect(results[0].snippet_title + results[0].snippet_desc).toContain("<mark>");
  });

  it("returns empty results for empty query", () => {
    createTask({ title: "Something" });
    expect(searchTasks("")).toHaveLength(0);
    expect(searchTasks("   ")).toHaveLength(0);
  });

  it("does not return archived tasks", () => {
    const task = createTask({ title: "Archived searchable task", description: "Hidden" });
    
    archiveTask(task.id);

    const results = searchTasks("Archived searchable");
    expect(results).toHaveLength(0);
  });

  it("handles invalid FTS5 query gracefully", () => {
    createTask({ title: "Normal task" });

    // These should not throw
    const results = searchTasks('"unclosed');
    expect(results).toHaveLength(0);
  });
});
