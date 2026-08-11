CREATE TABLE task_recurrence (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  original_task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  interval_type TEXT NOT NULL CHECK(interval_type IN ('daily', 'weekly', 'monthly', 'custom')),
  interval_days INTEGER,  -- used when interval_type = 'custom'
  end_date TEXT,          -- null = indefinite
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Links instances in a recurring series
CREATE TABLE recurrence_series (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  series_id TEXT NOT NULL,   -- UUID linking all instances
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  instance_number INTEGER NOT NULL,
  UNIQUE(series_id, instance_number)
);

CREATE INDEX idx_recurrence_original ON task_recurrence(original_task_id);
CREATE INDEX idx_series_id ON recurrence_series(series_id);
