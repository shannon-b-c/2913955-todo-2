import { describe, it, expect } from "vitest";
import { createTask, changeStatus, listTasks } from "@/lib/dal";

describe("Kanban — status changes", () => {
  it("dragging a task to Done sets status to Complete", () => {
    const task = createTask({ title: "Drag to done", due_date: "2026-08-11" });
    changeStatus(task.id, "Complete");
    const all = listTasks({ includeArchived: true });
    const t = all.find((t) => t.id === task.id);
    expect(t?.status).toBe("Complete");
  });

  it("dragging a task to InProgress sets status correctly", () => {
    const task = createTask({ title: "Drag to WIP" });
    changeStatus(task.id, "InProgress");
    const all = listTasks({ includeArchived: true });
    const t = all.find((t) => t.id === task.id);
    expect(t?.status).toBe("InProgress");
  });
});

describe("Today view — filtering", () => {
  it("overdue tasks have due_date < today and are not Complete", () => {
    const t1 = createTask({ title: "Past due", due_date: "2025-01-01" });
    const all = listTasks({ includeArchived: false });
    const today = new Date().toISOString().split("T")[0];
    const overdue = all.filter((t) => t.due_date && t.due_date < today && t.status !== "Complete");
    expect(overdue.some((t) => t.title === "Past due")).toBe(true);
  });

  it("in-progress tasks appear regardless of due date", () => {
    const t2 = createTask({ title: "WIP no date" });
    changeStatus(t2.id, "InProgress");
    const all = listTasks({ includeArchived: false });
    const wip = all.filter((t) => t.status === "InProgress");
    expect(wip.some((t) => t.title === "WIP no date")).toBe(true);
  });
});

describe("Appearance — density attribute does not affect data", () => {
  it("tasks are created normally regardless of appearance settings", () => {
    const task = createTask({ title: "Appearance test", priority: 2 });
    expect(task.title).toBe("Appearance test");
    expect(task.priority).toBe(2);
  });
});
