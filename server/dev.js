import { createServer } from 'node:http';
import { createServer as createViteServer } from 'vite';
import { createApp } from './app.js';

const app = createApp();
const server = createServer(app);
const vite = await createViteServer({ server: { middlewareMode: true, hmr: { server } }, appType: 'spa' });
app.use(vite.middlewares);
const port = Number(process.env.PORT || 5173);
server.listen(port, '127.0.0.1', () => console.log(`NEXUS running at http://127.0.0.1:${port}`));
