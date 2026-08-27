import type { Project } from '@hyphen-db-studio/schema-core';
import { TAB_CLIENT_ID } from './identity';

const BASE = `${import.meta.env.BASE_URL}api/projects`;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': TAB_CLIENT_ID,
      ...init?.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`API ${init?.method ?? 'GET'} ${path} failed: ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export function apiListProjects(): Promise<Project[]> {
  return request('');
}

export function apiCreateProject(project: Project): Promise<Project> {
  return request('', { method: 'POST', body: JSON.stringify(project) });
}

export function apiPutProject(project: Project): Promise<Project> {
  return request(`/${project.id}`, { method: 'PUT', body: JSON.stringify(project) });
}

export function apiPatchProject(id: string, patch: Partial<Pick<Project, 'name' | 'documentation'>>): Promise<Project> {
  return request(`/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

export function apiDeleteProject(id: string): Promise<void> {
  return request(`/${id}`, { method: 'DELETE' });
}

export function apiDuplicateProject(id: string): Promise<Project> {
  return request(`/${id}/duplicate`, { method: 'POST' });
}
