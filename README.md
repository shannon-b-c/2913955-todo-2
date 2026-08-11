# Shan Todo

A local-first, single-user task management app built with Next.js and SQLite. No accounts, no cloud — your data stays on your machine.

Built for COMS3011A Lab 2 (The Code Blitz) at the University of the Witwatersrand.

## Features

### Core
- **Create / Edit tasks** — title, description, due date, topic
- **Three fixed statuses** — Todo → In Progress → Complete
- **Archive** — tasks are never deleted, only archived
- **Sort** — by date, topic, status, or priority
- **Overdue detection** — derived at read time from `due_date`

### Data & Schema
- **Tags** — create, rename, colour, delete; assign to tasks; filter by intersection
- **Dependencies** — set blocker/blocked relationships with cycle detection (DFS)
- **Priority & effort** — P0–P3 priority levels and estimated hours
- **Recurrence** — daily, weekly, monthly, or custom intervals; auto-spawns next instance on completion with month-end clamping

### Input & Search
- **Full-text search** — FTS5-powered search across titles and descriptions with highlighted snippets

### Views & Interaction
- **Kanban board** — drag-and-drop tasks between Todo / In Progress / Done columns
- **Today view** — overdue + due today + in-progress tasks grouped for daily planning
- **Activity log** — append-only reverse-chronological feed of every mutation

### Time & History
- **Statistics dashboard** — completion streaks, activity heatmap, topic breakdown (Recharts)

### Quality & Confidence
- **70 passing tests** — Vitest with throwaway databases per test
- **Seed script** — generates realistic demo data (300 tasks, tags, dependencies, recurrence)

### Appearance
- **Theme** — light, dark, or system preference
- **Accent colour** — purple, blue, teal, green, orange, rose
- **Density** — compact or comfortable spacing

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Database | SQLite via `better-sqlite3` (WAL mode, foreign keys) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Charts | Recharts |
| Testing | Vitest |
| Theme | next-themes |

## Project Structure

```
shan-todo/
├── migrations/          # Additive SQL migrations (run on first boot)
├── scripts/
│   ├── seed.ts          # Generate demo data
│   └── demo-trim.ts     # Trim to ~100 demo-ready tasks
├── src/
│   ├── actions/         # Server actions (tasks, tags, recurrence)
│   ├── app/             # Next.js App Router pages
│   │   ├── page.tsx     # Task list with search
│   │   ├── board/       # Kanban board
│   │   ├── today/       # Today view
│   │   ├── activity/    # Activity log
│   │   ├── stats/       # Statistics dashboard
│   │   └── settings/    # Appearance settings
│   ├── components/      # React components
│   ├── lib/
│   │   ├── db.ts        # SQLite connection (dynamic path for tests)
│   │   ├── dal.ts       # Data Access Layer — all DB queries
│   │   └── migrate.ts   # Migration runner
│   └── __tests__/       # Vitest test suites
```

## Getting Started

### Prerequisites
- **Node.js** ≥ 20

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/shan-todo.git
cd shan-todo

# Install dependencies
npm install

# Seed demo data
npm run seed

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with Turbopack |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run test` | Run all tests |
| `npm run seed` | Generate 300 demo tasks |

## Architecture

**Data Access Layer (DAL)** — All database queries live in `src/lib/dal.ts`. Server actions call DAL functions, then call `revalidatePath()` to refresh the UI. This keeps the database logic testable without the Next.js layer.

**Migrations** — Additive SQL files in `migrations/` run automatically on first boot or test. A `_migrations` table tracks which have been applied.

**Tests** — Each test gets a throwaway SQLite database in `/tmp/`, runs all migrations, and cleans up after itself. No shared state between tests.

## License

MIT
