import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { RoomSummary } from '../../shared/types';
import { api, errorMessage } from '../api';
import bia from '../assets/bia.webp';
import { plural, roleLabels } from '../labels';

function winnersLabel(winners: string[]) {
  return winners.length ? `Bingo de ${winners.join(', ')}` : 'Terminou sem bingo';
}

function RoomList({ title, rooms }: { title: string; rooms: RoomSummary[] }) {
  if (!rooms.length) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="room-list">
        {rooms.map((room) => (
          <li key={room.code}>
            <Link to={`/sala/${room.code}`} className={`room-item ${room.status}`}>
              <strong>{room.name}</strong>
              <span>
                {room.status === 'active'
                  ? `${plural(room.drawnCount, 'pedra', 'pedras')} · ${plural(room.guestCount, 'convidado', 'convidados')}`
                  : winnersLabel(room.winners)}
              </span>
              <small>
                {room.role === 'host' ? 'Sala sua' : `Sala de ${room.hostName} · ${roleLabels[room.role]}`} ·{' '}
                {new Date(room.createdAt).toLocaleDateString('pt-BR')}
              </small>
              <em>{room.status === 'active' ? 'Voltar ao jogo' : 'Ver resultado'}</em>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Menu() {
  const [rooms, setRooms] = useState<RoomSummary[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    api<RoomSummary[]>('/rooms')
      .then(setRooms)
      .catch((cause) => setError(errorMessage(cause)));
  }, []);

  if (rooms?.length === 0) {
    return (
      <main className="page narrow centered">
        <img className="portrait" src={bia} alt="" width="440" height="492" />
        <h1>Bora jogar?</h1>
        <p className="empty">Crie a sua sala ou abra o link que alguém te mandou.</p>
        <Link to="/nova" className="button">
          Criar sala
        </Link>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>Suas salas</h1>
        <Link to="/nova" className="button">
          Criar sala
        </Link>
      </div>
      {error && <p className="notice error">{error}</p>}
      {rooms && (
        <>
          <RoomList title="Jogando agora" rooms={rooms.filter((room) => room.status === 'active')} />
          <RoomList title="Encerradas" rooms={rooms.filter((room) => room.status === 'finished')} />
        </>
      )}
    </main>
  );
}
