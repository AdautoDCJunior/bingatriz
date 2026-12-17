import { type Request, type Response, Router } from 'express';
import { z } from 'zod';
import { MAX_TOTAL, MIN_TOTAL, isTraditional } from '../shared/bingo.js';
import { currentUser, endSession, login, register, startSession, userView } from './auth.js';
import type { User } from './db.js';
import { broadcastRoom } from './realtime.js';
import * as rooms from './rooms.js';

const number = z.coerce.number().int().min(1).max(MAX_TOTAL);
const name = (label: string) =>
  z.string().trim().min(2, `${label} precisa de pelo menos 2 letras.`).max(40, `${label} pode ter até 40 letras.`);

const phoneBody = z.object({ phone: z.string().max(30) });
const registerBody = phoneBody.extend({ name: name('O nome') });
const numberBody = z.object({ number });
const markBody = numberBody.extend({ marked: z.boolean() });
const joinBody = z.object({ asViewer: z.boolean() });
const roomBody = z
  .object({
    name: name('O nome da sala'),
    maxGuests: z.number().int().min(1, 'Cabe pelo menos 1 pessoa.').max(500, 'Cabem até 500 pessoas.'),
    totalNumbers: z
      .number()
      .int()
      .min(MIN_TOTAL, `Use pelo menos ${MIN_TOTAL} números.`)
      .max(MAX_TOTAL, `Use até ${MAX_TOTAL} números.`),
    patterns: z.array(z.enum(['row', 'column', 'diagonal', 'full'])).min(1, 'Escolha o que vale bingo.'),
    hostPlays: z.boolean(),
  })
  .refine(
    ({ totalNumbers, patterns }) =>
      !isTraditional(totalNumbers) || patterns.every((pattern) => pattern === 'row' || pattern === 'full'),
    'Com 90 números, vale linha ou cartela cheia.',
  );

export const router = Router();

router.post('/login', async (req, res) => {
  const user = await login(phoneBody.parse(req.body).phone);
  startSession(res, user);
  res.json(userView(user));
});

router.post('/register', async (req, res) => {
  const body = registerBody.parse(req.body);
  const user = await register(body.name, body.phone);
  startSession(res, user);
  res.status(201).json(userView(user));
});

router.post('/logout', (_req, res) => {
  endSession(res);
  res.status(204).end();
});

router.get('/me', async (req, res) => {
  res.json(userView(await currentUser(req)));
});

router.get('/rooms', async (req, res) => {
  res.json(await rooms.listRooms(await currentUser(req)));
});

router.post('/rooms', async (req, res) => {
  const user = await currentUser(req);
  res.status(201).json({ code: await rooms.createRoom(user, roomBody.parse(req.body)) });
});

router.get('/rooms/:code', async (req, res) => {
  res.json(await rooms.roomState(req.params.code, await currentUser(req)));
});

type CodeParams = { code: string; number: string };

function roomAction(action: (req: Request<CodeParams>, user: User) => Promise<void>) {
  return async (req: Request<CodeParams>, res: Response) => {
    await action(req, await currentUser(req));
    await broadcastRoom(req.params.code);
    res.status(204).end();
  };
}

router.post(
  '/rooms/:code/join',
  roomAction((req, user) => rooms.joinRoom(req.params.code, user, joinBody.parse(req.body).asViewer)),
);

router.post(
  '/rooms/:code/drawn',
  roomAction((req, user) => rooms.drawNumber(req.params.code, user, numberBody.parse(req.body).number)),
);

router.put(
  '/rooms/:code/drawn/:number',
  roomAction((req, user) =>
    rooms.replaceNumber(
      req.params.code,
      user,
      number.parse(req.params.number),
      numberBody.parse(req.body).number,
    ),
  ),
);

router.delete(
  '/rooms/:code/drawn/:number',
  roomAction((req, user) => rooms.removeNumber(req.params.code, user, number.parse(req.params.number))),
);

router.post(
  '/rooms/:code/bingo',
  roomAction((req, user) => rooms.claimBingo(req.params.code, user)),
);

router.post(
  '/rooms/:code/finish',
  roomAction((req, user) => rooms.finishRoom(req.params.code, user)),
);

router.post('/rooms/:code/marks', async (req, res) => {
  const user = await currentUser(req);
  const body = markBody.parse(req.body);
  await rooms.markNumber(req.params.code, user, body.number, body.marked);
  res.status(204).end();
});
