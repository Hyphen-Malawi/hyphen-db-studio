import { createProject, type DatabaseType, type Project } from '@hyphen-db-studio/schema-core';
import { parseDbml } from '@hyphen-db-studio/dbml-parser';
import { create } from 'zustand';
import {
  apiCreateProject,
  apiDeleteProject,
  apiDuplicateProject,
  apiListProjects,
  apiPatchProject,
  apiPutProject,
} from '../lib/api';
import { clearLegacyProjects, loadLegacyProjects } from '../lib/persistence';
import { SAMPLE_DBML } from '../lib/sampleSchema';

interface ProjectsState {
  projects: Project[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  createNew: (name: string, databaseType?: DatabaseType, seedSample?: boolean) => Promise<Project>;
  duplicate: (id: string) => Promise<Project | null>;
  rename: (id: string, name: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  upsert: (project: Project) => Promise<void>;
  applyRemoteUpdate: (project: Project) => void;
  get: (id: string) => Project | undefined;
}

export const useProjectsStore = create<ProjectsState>((set, get) => ({
  projects: [],
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated) return;
    let projects = await apiListProjects();

    if (projects.length === 0) {
      const legacy = loadLegacyProjects();
      if (legacy.length > 0) {
        for (const project of legacy) {
          try {
            await apiCreateProject(project);
          } catch (err) {
            console.error('Failed to migrate legacy project to server', project.id, err);
          }
        }
        clearLegacyProjects();
        projects = await apiListProjects();
      }
    }

    set({ projects, hydrated: true });
  },

  createNew: async (name, databaseType = 'postgresql', seedSample = false) => {
    const project = createProject(name, databaseType);
    if (seedSample) {
      const { schema } = parseDbml(SAMPLE_DBML);
      project.dbmlSource = SAMPLE_DBML;
      project.schema = schema;
    }
    const saved = await apiCreateProject(project);
    set({ projects: [...get().projects, saved] });
    return saved;
  },

  duplicate: async (id) => {
    const saved = await apiDuplicateProject(id);
    if (!saved) return null;
    set({ projects: [...get().projects, saved] });
    return saved;
  },

  rename: async (id, name) => {
    const saved = await apiPatchProject(id, { name });
    set({ projects: get().projects.map((p) => (p.id === id ? saved : p)) });
  },

  remove: async (id) => {
    await apiDeleteProject(id);
    set({ projects: get().projects.filter((p) => p.id !== id) });
  },

  upsert: async (project) => {
    const saved = await apiPutProject(project);
    const projects = get().projects.some((p) => p.id === saved.id)
      ? get().projects.map((p) => (p.id === saved.id ? saved : p))
      : [...get().projects, saved];
    set({ projects });
  },

  /** Applies a project snapshot received over the collab WebSocket, without
   * round-tripping back to the server (it's already persisted there). */
  applyRemoteUpdate: (project) => {
    const projects = get().projects.some((p) => p.id === project.id)
      ? get().projects.map((p) => (p.id === project.id ? project : p))
      : [...get().projects, project];
    set({ projects });
  },

  get: (id) => get().projects.find((p) => p.id === id),
}));
