import { describe, it, expect } from "vitest";
import {
  createTask,
  getTask,
  listTasks,
  updateTask,
  archiveTask,
  unarchiveTask,
  changeStatus,
} from "@/lib/dal";
import type { Task } from "@/lib/dal";

// ─── CA1: Create a task ────────────────────────────────────────
describe("createTask", () => {
  it("creates a task with all four fields and returns it", () => {
    const task = createTask({
      title: "Submit report",
      description: "Final version",
      due_date: "2026-09-01",
      topic: "COMS3011A",
    });

    expect(task).toBeDefined();
    expect(task.id).toBeGreaterThan(0);
    expect(task.title).toBe("Submit report");
    expect(task.description).toBe("Final version");
    expect(task.due_date).toBe("2026-09-01");
    expect(task.topic).toBe("COMS3011A");
    expect(task.status).toBe("Todo");
    expect(task.archived_at).toBeNull();
    expect(task.created_at).toBeDefined();
    expect(task.updated_at).toBeDefined();
  });

  it("creates a task with only a title (other fields default)", () => {
    const task = createTask({ title: "Quick task" });

    expect(task.title).toBe("Quick task");
    expect(task.description).toBe("");
    expect(task.due_date).toBeNull();
    expect(task.topic).toBe("");
    expect(task.status).toBe("Todo");
  });

  it("persists the task so getTask can retrieve it", () => {
    const created = createTask({ title: "Persist me" });
    const fetched = getTask(created.id);

    expect(fetched).not.toBeNull();
    expect(fetched!.title).toBe("Persist me");
  });
});

// ─── CA2: Edit a task ──────────────────────────────────────────
describe("updateTask", () => {
  it("updates individual fields without touching others", () => {
    const task = createTask({
      title: "Original",
      description: "Desc",
      topic: "Work",
      due_date: "2026-12-01",
    });

    const updated = updateTask(task.id, { title: "Changed" });

    expect(updated).not.toBeNull();
    expect(updated!.title).toBe("Changed");
    expect(updated!.description).toBe("Desc");
    expect(updated!.topic).toBe("Work");
    expect(updated!.due_date).toBe("2026-12-01");
  });

  it("sets updated_at to a valid timestamp on update", () => {
    const task = createTask({ title: "Timestamp check" });

    const updated = updateTask(task.id, { title: "New title" });
    expect(updated).not.toBeNull();
    expect(updated!.updated_at).toBeDefined();
    // updated_at should be a valid SQLite datetime string
    expect(updated!.updated_at).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(updated!.title).toBe("New title");
  });

  it("returns null for a non-existent task", () => {
    const result = updateTask(99999, { title: "Nope" });
    expect(result).toBeNull();
  });
});

// ─── CA3: Archive a task ───────────────────────────────────────
describe("archiveTask", () => {
  it("sets archived_at and removes task from active list", () => {
    const task = createTask({ title: "To archive" });
    expect(task.archived_at).toBeNull();

    const archived = archiveTask(task.id);
    expect(archived).not.toBeNull();
    expect(archived!.archived_at).not.toBeNull();

    // Should not appear in active tasks
    const active = listTasks({ includeArchived: false });
    expect(active.find((t) => t.id === task.id)).toBeUndefined();
  });

  it("keeps archived task findable via includeArchived", () => {
    const task = createTask({ title: "Findable" });
    archiveTask(task.id);

    const allTasks = listTasks({ includeArchived: true });
    const found = allTasks.find((t) => t.id === task.id);
    expect(found).toBeDefined();
    expect(found!.archived_at).not.toBeNull();
  });

  it("archiving an already-archived task is idempotent", () => {
    const task = createTask({ title: "Double archive" });
    const first = archiveTask(task.id);
    const second = archiveTask(task.id);

    expect(first!.archived_at).toBe(second!.archived_at);
  });

  it("unarchiveTask restores the task to active list", () => {
    const task = createTask({ title: "Unarchive me" });
    archiveTask(task.id);

    const restored = unarchiveTask(task.id);
    expect(restored!.archived_at).toBeNull();

    const active = listTasks({ includeArchived: false });
    expect(active.find((t) => t.id === task.id)).toBeDefined();
  });
});

// ─── CA4: Sort the list ────────────────────────────────────────
describe("listTasks sorting", () => {
  it("sorts by topic ascending", () => {
    createTask({ title: "B task", topic: "Beta" });
    createTask({ title: "A task", topic: "Alpha" });
    createTask({ title: "C task", topic: "Charlie" });

    const tasks = listTasks({ sortBy: "topic", sortDir: "asc" });
    const topics = tasks.map((t) => t.topic);

    expect(topics).toEqual(["Alpha", "Beta", "Charlie"]);
  });

  it("sorts by due_date descending", () => {
    createTask({ title: "Later", due_date: "2026-12-25" });
    createTask({ title: "Sooner", due_date: "2026-08-15" });
    createTask({ title: "Middle", due_date: "2026-10-01" });

    const tasks = listTasks({ sortBy: "due_date", sortDir: "desc" });
    const dates = tasks.map((t) => t.due_date);

    expect(dates).toEqual(["2026-12-25", "2026-10-01", "2026-08-15"]);
  });

  it("sorts by status", () => {
    const t1 = createTask({ title: "Todo task" });
    const t2 = createTask({ title: "Done task" });
    changeStatus(t2.id, "Complete");
    const t3 = createTask({ title: "WIP task" });
    changeStatus(t3.id, "InProgress");

    const tasks = listTasks({ sortBy: "status", sortDir: "asc" });
    const statuses = tasks.map((t) => t.status);

    // 'Complete' < 'InProgress' < 'Todo' alphabetically
    expect(statuses).toEqual(["Complete", "InProgress", "Todo"]);
  });
});

// ─── CA5: Overdue is derived, never stored ─────────────────────
describe("overdue derivation", () => {
  it("marks a past-due incomplete task as overdue", () => {
    const task = createTask({
      title: "Past due",
      due_date: "2020-01-01",
    });

    const fetched = getTask(task.id);
    expect(fetched!.is_overdue).toBe(true);
  });

  it("does NOT mark a completed past-due task as overdue", () => {
    const task = createTask({
      title: "Done and past due",
      due_date: "2020-01-01",
    });
    changeStatus(task.id, "Complete");

    const fetched = getTask(task.id);
    expect(fetched!.is_overdue).toBe(false);
  });

  it("does NOT mark a future-due task as overdue", () => {
    const task = createTask({
      title: "Future task",
      due_date: "2099-12-31",
    });

    const fetched = getTask(task.id);
    expect(fetched!.is_overdue).toBe(false);
  });

  it("does NOT mark a task with no due date as overdue", () => {
    const task = createTask({ title: "No due date" });

    const fetched = getTask(task.id);
    expect(fetched!.is_overdue).toBe(false);
  });

  it("overdue is not a stored column — updating title does not affect it", () => {
    const task = createTask({
      title: "Overdue task",
      due_date: "2020-01-01",
    });

    // Verify overdue before edit
    expect(getTask(task.id)!.is_overdue).toBe(true);

    // Edit unrelated field
    updateTask(task.id, { title: "Edited title" });

    // Overdue should still be derived correctly
    expect(getTask(task.id)!.is_overdue).toBe(true);
    expect(getTask(task.id)!.title).toBe("Edited title");
  });
});

// ─── Status semantics ──────────────────────────────────────────
describe("changeStatus", () => {
  it("cycles through the three fixed statuses", () => {
    const task = createTask({ title: "Cycle" });
    expect(task.status).toBe("Todo");

    const inProgress = changeStatus(task.id, "InProgress");
    expect(inProgress!.status).toBe("InProgress");

    const complete = changeStatus(task.id, "Complete");
    expect(complete!.status).toBe("Complete");

    // Can go back to Todo
    const backToTodo = changeStatus(task.id, "Todo");
    expect(backToTodo!.status).toBe("Todo");
  });

  it("status is constrained to three values at the DB level", () => {
    const task = createTask({ title: "Constraint check" });

    // Attempting an invalid status should throw (CHECK constraint)
    expect(() => {
      changeStatus(task.id, "Overdue" as any);
    }).toThrow();
  });
});

// ─── Archive semantics ─────────────────────────────────────────
describe("archive never deletes", () => {
  it("archiving does not remove the row from the database", () => {
    const task = createTask({ title: "Still exists" });
    archiveTask(task.id);

    // getTask should still find it
    const fetched = getTask(task.id);
    expect(fetched).not.toBeNull();
    expect(fetched!.title).toBe("Still exists");
    expect(fetched!.archived_at).not.toBeNull();
  });

  it("listTasks with includeArchived=false excludes archived tasks", () => {
    const t1 = createTask({ title: "Active" });
    const t2 = createTask({ title: "Archived" });
    archiveTask(t2.id);

    const active = listTasks({ includeArchived: false });
    expect(active.find((t) => t.id === t1.id)).toBeDefined();
    expect(active.find((t) => t.id === t2.id)).toBeUndefined();
  });
});
