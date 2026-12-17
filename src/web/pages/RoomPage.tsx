import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useRoom } from '../useRoom';
import { Game } from './Game';
import { Invite } from './Invite';
import { Result } from './Result';

export function RoomPage({ topBar }: { topBar: ReactNode }) {
  const code = useParams().code!.toUpperCase();
  return <Room key={code} code={code} topBar={topBar} />;
}

function Room({ code, topBar }: { code: string; topBar: ReactNode }) {
  const { state, online, error, refresh, setMark } = useRoom(code);

  if (error) {
    return (
      <>
        {topBar}
        <main className="page narrow centered">
          <p className="notice error">{error}</p>
          <Link to="/" className="button">
            Voltar ao menu
          </Link>
        </main>
      </>
    );
  }
  if (!state) return <p className="loading">Abrindo a sala…</p>;
  if (state.joined && state.room.status === 'active') {
    return <Game state={state} online={online} setMark={setMark} />;
  }
  return (
    <>
      {topBar}
      {state.joined ? (
        <Result room={state.room} me={state.me} />
      ) : (
        <Invite invite={state.invite} onJoined={refresh} />
      )}
    </>
  );
}
