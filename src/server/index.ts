import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { config } from './config.js';
import { client, connect } from './db.js';
import { HttpError } from './errors.js';
import { startRealtime } from './realtime.js';
import { router } from './routes.js';

const webRoot = fileURLToPath(new URL('../web', import.meta.url));

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));

app.get('/health', async (_req, res) => {
  await client.db().command({ ping: 1 });
  res.json({ ok: true });
});

app.use('/api', router);
app.use('/api', () => {
  throw new HttpError(404, 'Caminho não encontrado.');
});

app.use(express.static(webRoot));
app.get('/{*path}', (_req, res) => {
  res.sendFile('index.html', { root: webRoot });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message });
    return;
  }
  if (error instanceof ZodError) {
    res.status(400).json({ message: error.issues[0].message });
    return;
  }
  if (error instanceof SyntaxError) {
    res.status(400).json({ message: 'Requisição inválida.' });
    return;
  }
  console.error(error);
  res.status(500).json({ message: 'Algo deu errado aqui. Tente de novo.' });
});

await connect();
const server = createServer(app);
startRealtime(server);
server.listen(config.port, () => console.log(`Bingatriz listening on ${config.port}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    await client.close();
    process.exit(0);
  });
}
