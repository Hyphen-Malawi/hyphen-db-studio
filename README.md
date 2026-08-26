# Schema Studio (hyphen-db-studio)

Internal database schema modeling and diagramming tool. This is **Milestone 1** of the
product spec: a local schema designer — DBML editing, ER diagramming, table groups,
import/export — with no auth, no backend, and no database yet (projects are persisted
to browser `localStorage`). Those land in later milestones (see spec section 34).

## What's here

- A DBML-like text editor (Monaco) that live-parses into a canonical schema model.
- An ER diagram canvas (React Flow) — drag tables, draw relationships by connecting
  column handles, group tables into visual domains, auto-layout, zoom/pan.
- Two-way sync: editing a table/column/relationship/group in the diagram or the
  properties panel regenerates the DBML source; editing the DBML source reparses
  into the diagram.
- Undo/redo, command palette (`Ctrl+K`), keyboard shortcuts.
- Import `.dbml`, export `.dbml`, `.sql` (PostgreSQL DDL), `.png`/`.svg` diagram snapshots.
- A per-project documentation panel (naming conventions / architecture notes).

## Repository layout

```
apps/web              React + Vite + TypeScript app (the whole product for M1)
packages/schema-core   Canonical schema types & model helpers
packages/dbml-parser   DBML text -> schema model
packages/dbml-generator schema model -> DBML text
packages/sql-generator schema model -> PostgreSQL DDL
packages/diagram-engine Auto-layout (dagre)
infrastructure/        Docker + nginx
```

This is an npm workspaces monorepo (no pnpm required).

## Run locally (no Docker)

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Run with Docker

```bash
docker compose up --build
```

Open http://localhost:8090. This builds the app and serves the static bundle via nginx —
there's no backend container yet since Milestone 1 has no server-side persistence.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + K` | Command palette |
| `Ctrl/Cmd + P` | Search / command palette |
| `Ctrl/Cmd + S` | Save |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` | Redo |
| `T` | Create table |
| `G` | Create group |
| `F` | Fit diagram to view |
| `Delete` / `Backspace` | Delete selection |

Relationships are created by dragging from one column's handle to another column's
handle on the diagram canvas.

## Not in this milestone

Per the product spec's milestone plan, the following are intentionally out of scope
here and belong to Milestones 2–4: authentication/roles, server-side persistence
(PostgreSQL) & audit logs, database introspection, MySQL/SQLite/Prisma/SQL importers,
schema diff & migration generation, Git integration, schema-as-code, and real-time
collaboration.
