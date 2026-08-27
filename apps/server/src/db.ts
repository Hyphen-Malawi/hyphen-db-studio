import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Project, Schema } from '@hyphen-db-studio/schema-core';

const DATABASE_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), 'data', 'hyphen-db-studio.sqlite');
fs.mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });

export const db = new DatabaseSync(DATABASE_PATH);
db.exec('PRAGMA journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    database_type TEXT NOT NULL,
    dbml_source TEXT NOT NULL DEFAULT '',
    schema_json TEXT NOT NULL,
    documentation TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

interface ProjectRow {
  id: string;
  name: string;
  database_type: string;
  dbml_source: string;
  schema_json: string;
  documentation: string | null;
  created_at: string;
  updated_at: string;
}

function rowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    databaseType: row.database_type as Project['databaseType'],
    dbmlSource: row.dbml_source,
    schema: JSON.parse(row.schema_json) as Schema,
    documentation: row.documentation ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const selectAllStmt = db.prepare('SELECT * FROM projects ORDER BY updated_at DESC');
const selectByIdStmt = db.prepare('SELECT * FROM projects WHERE id = ?');
const deleteStmt = db.prepare('DELETE FROM projects WHERE id = ?');
const upsertStmt = db.prepare(`
  INSERT INTO projects (id, name, database_type, dbml_source, schema_json, documentation, created_at, updated_at)
  VALUES (@id, @name, @databaseType, @dbmlSource, @schemaJson, @documentation, @createdAt, @updatedAt)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    database_type = excluded.database_type,
    dbml_source = excluded.dbml_source,
    schema_json = excluded.schema_json,
    documentation = excluded.documentation,
    updated_at = excluded.updated_at
`);

export function listProjects(): Project[] {
  return (selectAllStmt.all() as unknown as ProjectRow[]).map(rowToProject);
}

export function getProject(id: string): Project | undefined {
  const row = selectByIdStmt.get(id) as unknown as ProjectRow | undefined;
  return row ? rowToProject(row) : undefined;
}

export function upsertProject(project: Project): Project {
  upsertStmt.run({
    id: project.id,
    name: project.name,
    databaseType: project.databaseType,
    dbmlSource: project.dbmlSource,
    schemaJson: JSON.stringify(project.schema),
    documentation: project.documentation ?? null,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  });
  return getProject(project.id)!;
}

export function patchProject(id: string, patch: Partial<Pick<Project, 'name' | 'documentation'>>): Project | undefined {
  const existing = getProject(id);
  if (!existing) return undefined;
  return upsertProject({ ...existing, ...patch, updatedAt: new Date().toISOString() });
}

export function deleteProject(id: string): boolean {
  return deleteStmt.run(id).changes > 0;
}
