import { createProject, genId, type DatabaseType, type Project } from '@hyphen-db-studio/schema-core';
import { parseDbml } from '@hyphen-db-studio/dbml-parser';
import { create } from 'zustand';
import { loadProjects, saveProjects } from '../lib/persistence';
import { SAMPLE_DBML } from '../lib/sampleSchema';

interface ProjectsState {
  projects: Project[];
  hydrated: boolean;
  hydrate: () => void;
  createNew: (name: string, databaseType?: DatabaseType, seedSample?: boolean) => Project;
  duplicate: (id: string) => Project | null;
  rename: (id: string, name: string) => void;
  remove: (id: string) => void;
  upsert: (project: Project) => void;
  get: (id: string) => Project | undefined;
}

export const useProjectsStore = create<ProjectsState>((set, get) => ({
  projects: [],
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    set({ projects: loadProjects(), hydrated: true });
  },

  createNew: (name, databaseType = 'postgresql', seedSample = false) => {
    const project = createProject(name, databaseType);
    if (seedSample) {
      const { schema } = parseDbml(SAMPLE_DBML);
      project.dbmlSource = SAMPLE_DBML;
      project.schema = schema;
    }
    const projects = [...get().projects, project];
    set({ projects });
    saveProjects(projects);
    return project;
  },

  duplicate: (id) => {
    const source = get().get(id);
    if (!source) return null;
    const copy: Project = {
      ...source,
      id: genId('proj'),
      name: `${source.name} (copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const projects = [...get().projects, copy];
    set({ projects });
    saveProjects(projects);
    return copy;
  },

  rename: (id, name) => {
    const projects = get().projects.map((p) => (p.id === id ? { ...p, name, updatedAt: new Date().toISOString() } : p));
    set({ projects });
    saveProjects(projects);
  },

  remove: (id) => {
    const projects = get().projects.filter((p) => p.id !== id);
    set({ projects });
    saveProjects(projects);
  },

  upsert: (project) => {
    const projects = get().projects.some((p) => p.id === project.id)
      ? get().projects.map((p) => (p.id === project.id ? project : p))
      : [...get().projects, project];
    set({ projects });
    saveProjects(projects);
  },

  get: (id) => get().projects.find((p) => p.id === id),
}));
