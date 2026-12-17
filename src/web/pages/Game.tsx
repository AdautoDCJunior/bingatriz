import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cardNumbers, isWinning } from '../../shared/bingo';
import type { RoomState } from '../../shared/types';
import { api, errorMessage } from '../api';
import { BingoShout } from '../components/BingoShout';
import { Board } from '../components/Board';
import { CardGrid } from '../components/CardGrid';
import { Dialog } from '../components/Dialog';
import { EditBall } from '../components/EditBall';
import { GameStatus } from '../components/GameStatus';
import { History } from '../components/History';
import { Icon, type IconName } from '../components/Icon';
import { LastBall } from '../components/LastBall';
import { People } from '../components/People';
import { Share } from '../components/Share';
import { Winners } from '../components/Winners';
import { rulesLabel } from '../labels';
import { useWakeLock } from '../useWakeLock';

interface Props {
  state: Extract<RoomState, { joined: true }>;
  online: boolean;
  setMark: (number: number, marked: boolean) => void;
}

type Tab = IconName & ('panel' | 'card' | 'balls' | 'room');

const tabLabels: Record<Tab, string> = { panel: 'Painel', card: 'Cartela', balls: 'Pedras', room: 'Sala' };

const tabHints: Record<Tab, string> = {
  panel: 'Toque no número que saiu. Errou? Toque nele de novo.',
  card: 'Número piscando já saiu. Toque para marcar o X.',
  balls: 'As pedras novas aparecem aqui na hora.',
  room: 'O jogo continua nas outras abas.',
};

export function Game({ state, online, setMark }: Props) {
  const { room, me, readyNames } = state;
  const isHost = me.role === 'host';
  const tabs: Tab[] = [
    ...(isHost ? (['panel'] as const) : []),
    ...(me.card ? (['card'] as const) : []),
    'balls',
    'room',
  ];
  const [tab, setTab] = useState(tabs[0]);
  const [editing, setEditing] = useState<number | null>(null);
  const [dialog, setDialog] = useState<'share' | 'finish' | null>(null);
  const [error, setError] = useState('');
  const knownClaims = useRef(room.claims.map((claim) => claim.userId));
  const [shouting, setShouting] = useState<string[]>([]);

  useWakeLock();

  useEffect(() => {
    const current = room.claims.map((claim) => claim.userId);
    const fresh = current.filter((userId) => !knownClaims.current.includes(userId));
    knownClaims.current = current;
    setShouting((previous) => [...previous.filter((userId) => current.includes(userId)), ...fresh]);
    if (fresh.length) {
      setDialog(null);
      setEditing(null);
    }
  }, [room.claims]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(''), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  async function run(action: () => Promise<void>) {
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  function pick(number: number) {
    if (room.drawn.includes(number)) setEditing(number);
    else run(() => api(`/rooms/${room.code}/drawn`, 'POST', { number }));
  }

  function toggle(number: number, marked: boolean) {
    setMark(number, marked);
    run(async () => {
      try {
        await api(`/rooms/${room.code}/marks`, 'POST', { number, marked });
      } catch (cause) {
        setMark(number, !marked);
        throw cause;
      }
    });
  }

  const finish = () => run(() => api(`/rooms/${room.code}/finish`, 'POST'));
  const edit = isHost ? setEditing : undefined;
  const validMarks = me.marks.filter((number) => room.drawn.includes(number));
  const unmarked = me.card
    ? cardNumbers(me.card).filter((number) => room.drawn.includes(number) && !validMarks.includes(number)).length
    : 0;
  const claimed = room.claims.some((claim) => claim.userId === me.userId);
  const canShout = !!me.card && !claimed && isWinning(me.card, validMarks, room.patterns);
  const shouts = room.claims.filter((claim) => shouting.includes(claim.userId));

  return (
    <main className={`game ${isHost ? 'hosting' : me.card ? 'playing' : 'watching'}`}>
      <header className="game-bar">
        <Link to="/" className="game-back" aria-label="Voltar ao menu">
          <Icon name="back" />
        </Link>
        <h1>{room.name}</h1>
        <button className="button small secondary" onClick={() => setDialog('share')}>
          Convidar
        </button>
      </header>

      <LastBall drawn={room.drawn} total={room.totalNumbers} onEdit={edit} />

      <div className="game-content" key={tab}>
        {tab === 'panel' && (
          <div className="fit">
            <Board total={room.totalNumbers} drawn={room.drawn} onPick={pick} />
          </div>
        )}
        {tab === 'card' && (
          <div className="fit">
            <CardGrid
              card={me.card!}
              total={room.totalNumbers}
              drawn={room.drawn}
              marks={me.marks}
              onToggle={toggle}
            />
          </div>
        )}
        {tab === 'balls' && (
          <div className="scroll">
            {!isHost && <Board total={room.totalNumbers} drawn={room.drawn} />}
            <section>
              <h2>Na ordem em que saíram</h2>
              <History drawn={room.drawn} total={room.totalNumbers} onEdit={edit} />
            </section>
          </div>
        )}
        {tab === 'room' && (
          <div className="scroll">
            <p className="rules">
              Sala criada por {room.hostName}
              <br />
              {rulesLabel(room.totalNumbers, room.patterns)}
            </p>
            {room.claims.length > 0 && (
              <section>
                <h2>Quem já fez bingo</h2>
                <Winners claims={room.claims} />
              </section>
            )}
            <People room={room} />
            {isHost && (
              <button className="button danger" onClick={() => setDialog('finish')}>
                Encerrar sala
              </button>
            )}
          </div>
        )}
      </div>

      <div className="game-status" role="status">
        <GameStatus
          online={online}
          canShout={canShout}
          readyCount={room.readyCount}
          readyNames={readyNames}
          isHost={isHost}
          hint={tabHints[tab]}
          onShout={() => run(() => api(`/rooms/${room.code}/bingo`, 'POST'))}
        />
      </div>

      <nav className="game-tabs" aria-label="Partes do jogo">
        {tabs.map((item) => (
          <button key={item} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}>
            <Icon name={item} />
            {tabLabels[item]}
            {item === 'card' && tab !== 'card' && unmarked > 0 && (
              <b aria-label={`${unmarked} para marcar`}>{unmarked}</b>
            )}
          </button>
        ))}
      </nav>

      {error && (
        <p className="toast" role="alert">
          {error}
        </p>
      )}
      {editing !== null && (
        <EditBall
          key={editing}
          code={room.code}
          number={editing}
          total={room.totalNumbers}
          drawn={room.drawn}
          onClose={() => setEditing(null)}
        />
      )}
      {dialog === 'share' && <Share room={room} onClose={() => setDialog(null)} />}
      {dialog === 'finish' && (
        <Dialog title="Encerrar a sala?" onClose={() => setDialog(null)}>
          <p>O jogo termina para todo mundo, e o resultado fica guardado no menu de cada um.</p>
          <div className="stack">
            <button className="button danger" onClick={finish}>
              Encerrar
            </button>
            <button className="button ghost" onClick={() => setDialog(null)}>
              Continuar jogando
            </button>
          </div>
        </Dialog>
      )}
      {shouts.length > 0 && (
        <BingoShout claims={shouts} isHost={isHost} onClose={() => setShouting([])} onFinish={finish} />
      )}
    </main>
  );
}
