import type { Project } from '@hyphen-db-studio/schema-core';

const LEGACY_STORAGE_KEY = 'hyphen-db-studio:projects:v1';

/** Projects saved by the old localStorage-only (Milestone 1) build, kept
 * around only so `useProjectsStore.hydrate` can migrate them to the server
 * the first time it finds an empty database. */
export function loadLegacyProjects(): Project[] {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearLegacyProjects(): void {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // ignore
  }
}
