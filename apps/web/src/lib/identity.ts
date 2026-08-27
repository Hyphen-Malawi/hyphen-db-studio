const IDENTITY_KEY = 'hyphen-db-studio:identity:v1';

export interface Identity {
  id: string;
  name: string;
  color: string;
}

const ADJECTIVES = ['Swift', 'Amber', 'Quiet', 'Bold', 'Calm', 'Bright', 'Nimble', 'Steady'];
const ANIMALS = ['Falcon', 'Otter', 'Lynx', 'Heron', 'Fox', 'Wren', 'Badger', 'Pike'];
const COLORS = ['#0ea5e9', '#6366f1', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function createIdentity(): Identity {
  return {
    id: crypto.randomUUID(),
    name: `${randomFrom(ADJECTIVES)} ${randomFrom(ANIMALS)}`,
    color: randomFrom(COLORS),
  };
}

let cached: Identity | null = null;

export function getIdentity(): Identity {
  if (cached) return cached;
  try {
    const raw = localStorage.getItem(IDENTITY_KEY);
    if (raw) {
      cached = JSON.parse(raw) as Identity;
      return cached;
    }
  } catch {
    // fall through to creating a fresh identity
  }
  const identity = createIdentity();
  try {
    localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
  } catch {
    // localStorage unavailable - identity just won't persist across reloads
  }
  cached = identity;
  return identity;
}

/** Stable for this browser tab's lifetime; lets the server exclude our own
 * WS connection when broadcasting a save we just made over REST. */
export const TAB_CLIENT_ID = crypto.randomUUID();
