ALTER TABLE tasks ADD COLUMN priority INTEGER DEFAULT NULL;
ALTER TABLE tasks ADD COLUMN effort_hours REAL DEFAULT NULL;

CREATE INDEX idx_tasks_priority ON tasks(priority);
