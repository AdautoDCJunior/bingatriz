import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import type { RoomState, RoomView } from '../shared/types';
import { api, errorMessage } from './api';

export function useRoom(code: string) {
  const [state, setState] = useState<RoomState>();
  const [online, setOnline] = useState(true);
  const [error, setError] = useState('');

  const accept = useCallback((next: RoomState | null) => {
    if (!next) return;
    setState((current) =>
      current?.joined && next.joined && next.room.version < current.room.version ? current : next,
    );
  }, []);

  const refresh = useCallback(async () => {
    accept(await api<RoomState>(`/rooms/${code}`));
  }, [accept, code]);

  useEffect(() => {
    refresh().catch((cause) => setError(errorMessage(cause)));
  }, [refresh]);

  const joined = state?.joined ?? false;

  useEffect(() => {
    if (!joined) return;
    const socket = io();
    const watch = () => socket.emit('watch', code, accept);

    socket.on('connect', () => {
      setOnline(true);
      watch();
    });
    socket.on('disconnect', () => setOnline(false));
    socket.on('connect_error', () => setOnline(false));
    socket.on('room', (room: RoomView) =>
      setState((current) =>
        current?.joined && room.version >= current.room.version ? { ...current, room } : current,
      ),
    );
    socket.on('ready', ({ version, names }: { version: number; names: string[] }) =>
      setState((current) =>
        current?.joined && version >= current.room.version ? { ...current, readyNames: names } : current,
      ),
    );

    const onVisible = () => {
      if (document.visibilityState === 'visible' && socket.connected) watch();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      socket.disconnect();
    };
  }, [accept, code, joined]);

  const setMark = useCallback((number: number, marked: boolean) => {
    setState((current) => {
      if (!current?.joined) return current;
      const others = current.me.marks.filter((mark) => mark !== number);
      return { ...current, me: { ...current.me, marks: marked ? [...others, number] : others } };
    });
  }, []);

  return { state, online, error, refresh, setMark };
}
