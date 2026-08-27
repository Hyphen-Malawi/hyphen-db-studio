import type { FastifyInstance } from 'fastify';
import { genId } from '@hyphen-db-studio/schema-core';
import type { Project } from '@hyphen-db-studio/schema-core';
import { deleteProject, getProject, listProjects, patchProject, upsertProject } from '../db';
import { broadcastProjectUpdate } from '../ws/collab';

function clientIdOf(req: { headers: Record<string, unknown> }): string | undefined {
  const value = req.headers['x-client-id'];
  return typeof value === 'string' ? value : undefined;
}

export function registerProjectRoutes(app: FastifyInstance): void {
  app.get('/api/projects', async () => listProjects());

  app.get('/api/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = getProject(id);
    if (!project) return reply.code(404).send({ error: 'Project not found' });
    return project;
  });

  app.post('/api/projects', async (req, reply) => {
    const project = req.body as Project;
    const saved = upsertProject(project);
    reply.code(201);
    return saved;
  });

  app.put('/api/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const project = req.body as Project;
    if (project.id !== id) return reply.code(400).send({ error: 'Project id mismatch' });
    const saved = upsertProject(project);
    broadcastProjectUpdate(id, saved, clientIdOf(req));
    return saved;
  });

  app.patch('/api/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const patch = req.body as Partial<Pick<Project, 'name' | 'documentation'>>;
    const saved = patchProject(id, patch);
    if (!saved) return reply.code(404).send({ error: 'Project not found' });
    broadcastProjectUpdate(id, saved, clientIdOf(req));
    return saved;
  });

  app.delete('/api/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const ok = deleteProject(id);
    if (!ok) return reply.code(404).send({ error: 'Project not found' });
    reply.code(204);
  });

  app.post('/api/projects/:id/duplicate', async (req, reply) => {
    const { id } = req.params as { id: string };
    const source = getProject(id);
    if (!source) return reply.code(404).send({ error: 'Project not found' });
    const now = new Date().toISOString();
    const copy: Project = { ...source, id: genId('proj'), name: `${source.name} (copy)`, createdAt: now, updatedAt: now };
    const saved = upsertProject(copy);
    reply.code(201);
    return saved;
  });
}
