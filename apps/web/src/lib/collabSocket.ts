import type { Project } from '@hyphen-db-studio/schema-core';
import { getIdentity, TAB_CLIENT_ID } from './identity';

export interface Peer {
  clientId: string;
  name: string;
  color: string;
}

export interface CollabHandlers {
  onPresence: (peers: Peer[]) => void;
  onProjectUpdate: (project: Project) => void;
}

export interface CollabSession {
  close: () => void;
}

const RECONNECT_DELAY_MS = 1500;

export function connectCollab(projectId: string, handlers: CollabHandlers): CollabSession {
  const identity = getIdentity();
  let socket: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  function connect() {
    if (closed) return;
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const params = new URLSearchParams({
      clientId: TAB_CLIENT_ID,
      name: identity.name,
      color: identity.color,
    });
    socket = new WebSocket(
      `${protocol}://${window.location.host}${import.meta.env.BASE_URL}ws/projects/${projectId}?${params.toString()}`,
    );

    socket.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(event.data as string);
        if (msg.type === 'presence') handlers.onPresence(msg.peers as Peer[]);
        else if (msg.type === 'project:update') handlers.onProjectUpdate(msg.project as Project);
      } catch (err) {
        console.error('Failed to parse collab message', err);
      }
    });

    socket.addEventListener('close', () => {
      if (closed) return;
      reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
    });
  }

  connect();

  return {
    close: () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socket?.close();
    },
  };
}
