# Schema Studio (hyphen-db-studio)

Internal database schema modeling and diagramming tool: DBML editing, ER diagramming,
table groups, import/export, server-side persistence (SQLite), and live collaboration
(WebSockets) — anyone with a link to a project sees everyone else's edits as they save.
No auth — this is an internal tool, and collaborators are identified only by an
anonymous name/color for presence display.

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
- Server-side persistence in SQLite, with a small REST API (`apps/server`).
- Live collaboration: every project is a WebSocket "room" — saving broadcasts your
  change to everyone else viewing that project (last write wins; no field-level
  merge), and a presence strip in the toolbar shows who else is there.

## Repository layout

```
apps/web              React + Vite + TypeScript app (the editor UI)
apps/server            Fastify + SQLite + WebSocket API
packages/schema-core   Canonical schema types & model helpers
packages/dbml-parser   DBML text -> schema model
packages/dbml-generator schema model -> DBML text
packages/sql-generator schema model -> PostgreSQL DDL
packages/diagram-engine Auto-layout (dagre)
infrastructure/        Docker
```

This is an npm workspaces monorepo (no pnpm required).

## Run locally (no Docker)

```bash
npm install
npm run dev
```

Runs the Vite dev server (http://localhost:5173) and the API/WS server
(http://localhost:3000) together; Vite proxies `/api` and `/ws` to the server. The
SQLite file is created at `apps/server/data/hyphen-db-studio.sqlite` on first run.

## Run with Docker

```bash
docker compose up --build
```

Open http://localhost:8090. A single container builds the web app and serves the
static bundle, REST API, and WebSocket endpoint together; the SQLite database lives
in a named volume (`db-data`) so it survives container restarts.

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


