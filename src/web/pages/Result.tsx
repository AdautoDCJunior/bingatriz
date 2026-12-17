import { Link } from 'react-router-dom';
import type { MemberView, RoomView } from '../../shared/types';
import { CardGrid } from '../components/CardGrid';
import { History } from '../components/History';
import { People } from '../components/People';
import { Winners } from '../components/Winners';
import { rulesLabel } from '../labels';

export function Result({ room, me }: { room: RoomView; me: MemberView }) {
  return (
    <main className="page">
      <div className="room-head">
        <div className="room-title">
          <h1>{room.name}</h1>
          <p>Sala criada por {room.hostName} · encerrada</p>
          <p>{rulesLabel(room.totalNumbers, room.patterns)}</p>
        </div>
      </div>
      <section className="sheet">
        <h2>{room.claims.length ? 'Quem fez bingo' : 'Ninguém fez bingo'}</h2>
        {room.claims.length > 0 && <Winners claims={room.claims} />}
      </section>
      {me.card && (
        <section>
          <h2>Sua cartela</h2>
          <div className="card-box">
            <CardGrid card={me.card} total={room.totalNumbers} drawn={room.drawn} marks={me.marks} />
          </div>
        </section>
      )}
      <section>
        <h2>Pedras na ordem em que saíram ({room.drawn.length})</h2>
        <History drawn={room.drawn} total={room.totalNumbers} />
      </section>
      <People room={room} />
      <Link to="/" className="button secondary">
        Voltar ao menu
      </Link>
    </main>
  );
}
