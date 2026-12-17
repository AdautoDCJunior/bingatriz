import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import type { RoomState } from '../shared/types.js';
import { userFromCookie } from './auth.js';
import type { User } from './db.js';
import { roomSnapshot, roomState } from './rooms.js';

let io: Server;

const roomChannel = (code: string) => `room:${code}`;
const hostChannel = (code: string) => `host:${code}`;

export function startRealtime(server: HttpServer) {
  io = new Server(server);

  io.use(async (socket, next) => {
    const user = await userFromCookie(socket.handshake.headers.cookie);
    if (!user) return next(new Error('unauthorized'));
    socket.data.user = user;
    next();
  });

  io.on('connection', (socket) => {
    socket.on('watch', async (code: unknown, reply: unknown) => {
      if (typeof code !== 'string' || typeof reply !== 'function') return;
      try {
        const state: RoomState = await roomState(code, socket.data.user as User);
        if (state.joined) {
          await socket.join(roomChannel(state.room.code));
          if (state.me.role === 'host') await socket.join(hostChannel(state.room.code));
        }
        reply(await roomState(code, socket.data.user as User));
      } catch (error) {
        console.error('watch failed', error);
        reply(null);
      }
    });
  });
}

export async function broadcastRoom(code: string) {
  const { view, readyNames } = await roomSnapshot(code);
  io.to(roomChannel(view.code)).emit('room', view);
  io.to(hostChannel(view.code)).emit('ready', { version: view.version, names: readyNames });
}
