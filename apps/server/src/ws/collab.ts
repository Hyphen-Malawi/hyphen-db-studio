import type { FastifyInstance } from 'fastify';
import type { WebSocket } from 'ws';
import type { Project } from '@hyphen-db-studio/schema-core';

interface Peer {
  clientId: string;
  name: string;
  color: string;
}

interface RoomEntry {
  socket: WebSocket;
  peer: Peer;
}

const rooms = new Map<string, Map<string, RoomEntry>>();

function broadcastPresence(projectId: string) {
  const room = rooms.get(projectId);
  if (!room) return;
  const peers = [...room.values()].map((entry) => entry.peer);
  const message = JSON.stringify({ type: 'presence', peers });
  for (const { socket } of room.values()) {
    if (socket.readyState === socket.OPEN) socket.send(message);
  }
}

export function broadcastProjectUpdate(projectId: string, project: Project, excludeClientId?: string): void {
  const room = rooms.get(projectId);
  if (!room) return;
  const message = JSON.stringify({ type: 'project:update', project });
  for (const [clientId, { socket }] of room) {
    if (clientId === excludeClientId) continue;
    if (socket.readyState === socket.OPEN) socket.send(message);
  }
}

export function registerCollabRoutes(app: FastifyInstance): void {
  app.get('/ws/projects/:id', { websocket: true }, (socket, req) => {
    const { id } = req.params as { id: string };
    const query = req.query as Record<string, string | undefined>;
    const clientId = query.clientId ?? `anon_${Math.random().toString(36).slice(2)}`;
    const peer: Peer = {
      clientId,
      name: query.name || 'Anonymous',
      color: query.color || '#64748b',
    };

    let room = rooms.get(id);
    if (!room) {
      room = new Map();
      rooms.set(id, room);
    }
    room.set(clientId, { socket, peer });
    broadcastPresence(id);

    socket.on('close', () => {
      const current = rooms.get(id);
      if (!current) return;
      current.delete(clientId);
      if (current.size === 0) rooms.delete(id);
      else broadcastPresence(id);
    });
  });
}
