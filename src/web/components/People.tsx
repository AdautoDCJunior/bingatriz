import type { RoomView } from '../../shared/types';

export function People({ room }: { room: RoomView }) {
  return (
    <section>
      <h2>
        Quem está na sala{' '}
        <small>
          {room.guestCount} de {room.maxGuests}
        </small>
      </h2>
      <ul className="people">
        {room.people.map((person, index) => (
          <li key={index}>
            {person.name}
            <small>
              {person.role === 'host' ? 'comanda a sala' : person.hasCard ? 'joga' : 'acompanha'}
              {person.role === 'host' && person.hasCard && ' e joga'}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}
