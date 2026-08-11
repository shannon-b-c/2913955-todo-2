import { describe, it, expect } from "vitest";
import {
  createTask,
  getTask,
  listTags,
  createTag,
  renameTag,
  colourTag,
  deleteTag,
  addTagToTask,
  removeTagFromTask,
  getTaskTags,
  listTasks,
  addDependency,
  removeDependency,
  getBlockers,
  getBlockedBy,
  isBlocked,
  changeStatus,
  getActivityLog,
  getTaskHistory,
  updateTask,
  archiveTask,
} from "@/lib/dal";

// ─── DS2: Tags ─────────────────────────────────────────────────
describe("Tags", () => {
  it("creates a tag with name and colour", () => {
    const tag = createTag("urgent", "#ef4444");
    expect(tag.name).toBe("urgent");
    expect(tag.colour).toBe("#ef4444");
    expect(tag.id).toBeGreaterThan(0);
  });

  it("lists all tags alphabetically", () => {
    createTag("beta", "#000");
    createTag("alpha", "#111");
    createTag("charlie", "#222");

    const tags = listTags();
    expect(tags.map((t) => t.name)).toEqual(["alpha", "beta", "charlie"]);
  });

  it("renames a tag and updates all tasks carrying it", () => {
    const tag = createTag("old-name", "#333");
    const task = createTask({ title: "Tagged task" });
    addTagToTask(task.id, tag.id);

    const renamed = renameTag(tag.id, "new-name");
    expect(renamed!.name).toBe("new-name");

    // Task should reflect the new name
    const fetched = getTask(task.id);
    expect(fetched!.tags!.find((t) => t.id === tag.id)?.name).toBe("new-name");
  });

  it("colours a tag", () => {
    const tag = createTag("colorful", "#000");
    const updated = colourTag(tag.id, "#ff0000");
    expect(updated!.colour).toBe("#ff0000");
  });

  it("deletes a tag and removes it from tasks", () => {
    const tag = createTag("temp", "#000");
    const task = createTask({ title: "Will lose tag" });
    addTagToTask(task.id, tag.id);

    expect(getTaskTags(task.id)).toHaveLength(1);
    deleteTag(tag.id);
    expect(getTaskTags(task.id)).toHaveLength(0);
  });

  it("adds and removes tags from a task", () => {
    const tag1 = createTag("tag1", "#111");
    const tag2 = createTag("tag2", "#222");
    const task = createTask({ title: "Multi-tag" });

    addTagToTask(task.id, tag1.id);
    addTagToTask(task.id, tag2.id);
    expect(getTaskTags(task.id)).toHaveLength(2);

    removeTagFromTask(task.id, tag1.id);
    expect(getTaskTags(task.id)).toHaveLength(1);
    expect(getTaskTags(task.id)[0].id).toBe(tag2.id);
  });

  it("filters tasks by multiple tags (intersection)", () => {
    const tagA = createTag("filterA", "#aaa");
    const tagB = createTag("filterB", "#bbb");

    const t1 = createTask({ title: "Both tags" });
    addTagToTask(t1.id, tagA.id);
    addTagToTask(t1.id, tagB.id);

    const t2 = createTask({ title: "Only A" });
    addTagToTask(t2.id, tagA.id);

    const t3 = createTask({ title: "No tags" });

    // Filter by both tags: only t1 should match (intersection)
    const filtered = listTasks({ tagIds: [tagA.id, tagB.id] });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe(t1.id);

    // Filter by tag A only: t1 and t2 should match
    const filteredA = listTasks({ tagIds: [tagA.id] });
    expect(filteredA).toHaveLength(2);
  });

  it("tasks include tags in their response", () => {
    const tag = createTag("visible", "#abc");
    const task = createTask({ title: "Has tags" });
    addTagToTask(task.id, tag.id);

    const fetched = getTask(task.id);
    expect(fetched!.tags).toHaveLength(1);
    expect(fetched!.tags![0].name).toBe("visible");
  });
});

// ─── DS4: Dependencies ─────────────────────────────────────────
describe("Dependencies", () => {
  it("adds a dependency between two tasks", () => {
    const a = createTask({ title: "Blocker" });
    const b = createTask({ title: "Blocked" });

    const result = addDependency(a.id, b.id);
    expect(result.ok).toBe(true);

    expect(isBlocked(b.id)).toBe(true);
    expect(isBlocked(a.id)).toBe(false);
  });

  it("shows blockers and blocked-by relationships", () => {
    const a = createTask({ title: "A" });
    const b = createTask({ title: "B" });

    addDependency(a.id, b.id);

    const blockers = getBlockers(b.id);
    expect(blockers).toHaveLength(1);
    expect(blockers[0].id).toBe(a.id);

    const blocked = getBlockedBy(a.id);
    expect(blocked).toHaveLength(1);
    expect(blocked[0].id).toBe(b.id);
  });

  it("rejects self-dependency", () => {
    const a = createTask({ title: "Self" });
    const result = addDependency(a.id, a.id);
    expect(result.ok).toBe(false);
  });

  it("detects and rejects cycles: A→B→C→A", () => {
    const a = createTask({ title: "A" });
    const b = createTask({ title: "B" });
    const c = createTask({ title: "C" });

    addDependency(a.id, b.id); // A blocks B
    addDependency(b.id, c.id); // B blocks C

    // Attempting C blocks A would create A→B→C→A
    const result = addDependency(c.id, a.id);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      // Cycle path should include A, B, C
      expect(result.cycle.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("detects direct cycle: A→B→A", () => {
    const a = createTask({ title: "X" });
    const b = createTask({ title: "Y" });

    addDependency(a.id, b.id);
    const result = addDependency(b.id, a.id);
    expect(result.ok).toBe(false);
  });

  it("completing blocker unblocks dependent task", () => {
    const blocker = createTask({ title: "Blocker" });
    const blocked = createTask({ title: "Blocked" });

    addDependency(blocker.id, blocked.id);
    expect(isBlocked(blocked.id)).toBe(true);

    changeStatus(blocker.id, "Complete");
    expect(isBlocked(blocked.id)).toBe(false);
  });

  it("removes a dependency", () => {
    const a = createTask({ title: "A" });
    const b = createTask({ title: "B" });

    addDependency(a.id, b.id);
    expect(isBlocked(b.id)).toBe(true);

    removeDependency(a.id, b.id);
    expect(isBlocked(b.id)).toBe(false);
  });

  it("tasks include blocker/blocks arrays", () => {
    const a = createTask({ title: "Blocker" });
    const b = createTask({ title: "Blocked" });
    addDependency(a.id, b.id);

    const fetchedB = getTask(b.id);
    expect(fetchedB!.blockers).toContain(a.id);

    const fetchedA = getTask(a.id);
    expect(fetchedA!.blocks).toContain(b.id);
  });
});

// ─── TH1: Activity log ─────────────────────────────────────────
describe("Activity log", () => {
  it("logs task creation", () => {
    createTask({ title: "Logged task" });
    const log = getActivityLog(10);

    const entry = log.find((e) => e.action === "created" && e.new_value === "Logged task");
    expect(entry).toBeDefined();
  });

  it("logs edits with old and new values", () => {
    const task = createTask({ title: "Original" });
    updateTask(task.id, { title: "Changed" });

    const history = getTaskHistory(task.id);
    const editEntry = history.find((e) => e.action === "edited" && e.field === "title");
    expect(editEntry).toBeDefined();
    expect(editEntry!.old_value).toBe("Original");
    expect(editEntry!.new_value).toBe("Changed");
  });

  it("logs status changes", () => {
    const task = createTask({ title: "Status change" });
    changeStatus(task.id, "InProgress");

    const history = getTaskHistory(task.id);
    const statusEntry = history.find((e) => e.action === "status_changed");
    expect(statusEntry).toBeDefined();
    expect(statusEntry!.old_value).toBe("Todo");
    expect(statusEntry!.new_value).toBe("InProgress");
  });

  it("logs archiving as a new row, not a deletion", () => {
    const task = createTask({ title: "Archive me" });
    archiveTask(task.id);

    const history = getTaskHistory(task.id);
    const archiveEntry = history.find((e) => e.action === "archived");
    expect(archiveEntry).toBeDefined();

    // Task should still be in the DB
    const fetched = getTask(task.id);
    expect(fetched).not.toBeNull();
  });

  it("activity log is reverse-chronological", () => {
    createTask({ title: "First" });
    createTask({ title: "Second" });
    createTask({ title: "Third" });

    const log = getActivityLog(10);
    // Most recent should be first
    const createEntries = log.filter((e) => e.action === "created");
    expect(createEntries[0].new_value).toBe("Third");
    expect(createEntries[1].new_value).toBe("Second");
    expect(createEntries[2].new_value).toBe("First");
  });

  it("activity log is append-only — entries are never deleted", () => {
    const task = createTask({ title: "Persistent log" });
    const beforeCount = getActivityLog(100).length;

    updateTask(task.id, { title: "Updated" });
    archiveTask(task.id);

    const afterCount = getActivityLog(100).length;
    // Should have more entries, not fewer
    expect(afterCount).toBeGreaterThan(beforeCount);
  });

  it("every mutation type appears in the feed", () => {
    const task = createTask({ title: "Full lifecycle" });
    updateTask(task.id, { title: "Edited" });
    changeStatus(task.id, "Complete");
    archiveTask(task.id);

    const log = getActivityLog(100);
    const actions = new Set(log.map((e) => e.action));

    expect(actions.has("created")).toBe(true);
    expect(actions.has("edited")).toBe(true);
    expect(actions.has("status_changed")).toBe(true);
    expect(actions.has("archived")).toBe(true);
  });
});
