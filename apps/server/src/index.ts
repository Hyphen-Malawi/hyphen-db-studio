import fs from 'node:fs';
import path from 'node:path';
import fastifyStatic from '@fastify/static';
import fastifyWebsocket from '@fastify/websocket';
import Fastify from 'fastify';
import { registerProjectRoutes } from './routes/projects';
import { registerCollabRoutes } from './ws/collab';

const PORT = Number(process.env.PORT ?? 3000);
const WEB_DIST = process.env.WEB_DIST ?? path.join(process.cwd(), '..', 'web', 'dist');
// Set when the app is deployed under a shared host at ip/project-name instead of its own
// port/domain (e.g. '/hyphen-db-studio') - must match the web build's VITE_BASE_PATH.
const BASE_PATH = (process.env.BASE_PATH ?? '').replace(/\/$/, '');

async function main() {
  const app = Fastify({ logger: true });

  await app.register(fastifyWebsocket);

  const serveStatic = fs.existsSync(WEB_DIST);
  if (serveStatic) {
    await app.register(fastifyStatic, { root: WEB_DIST, prefix: `${BASE_PATH}/` });
  }

  await app.register(
    async (instance) => {
      registerProjectRoutes(instance);
      registerCollabRoutes(instance);
    },
    { prefix: BASE_PATH },
  );

  app.setNotFoundHandler((req, reply) => {
    if (req.raw.url?.startsWith(`${BASE_PATH}/api`) || req.raw.url?.startsWith(`${BASE_PATH}/ws`)) {
      reply.code(404).send({ error: 'Not found' });
      return;
    }
    if (serveStatic) {
      reply.sendFile('index.html');
      return;
    }
    reply.code(404).send({ error: 'Not found (web build not present - run the Vite dev server separately)' });
  });

  await app.listen({ port: PORT, host: '0.0.0.0' });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
