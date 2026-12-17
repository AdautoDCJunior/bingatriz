import type { CSSProperties } from 'react';
import { columnOf } from '../../shared/bingo';

interface Props {
  total: number;
  drawn: number[];
  onPick?: (number: number) => void;
}

export function Board({ total, drawn, onPick }: Props) {
  const called = new Set(drawn);
  const last = drawn.at(-1);

  return (
    <div className="board" style={{ '--rows': Math.ceil(total / 8) } as CSSProperties}>
      {Array.from({ length: total }, (_, index) => index + 1).map((number) => {
        const className = [
          'board-cell',
          `tone-${columnOf(number, total) % 5}`,
          called.has(number) && 'called',
          number === last && 'last',
        ]
          .filter(Boolean)
          .join(' ');
        return onPick ? (
          <button
            key={number}
            className={className}
            aria-label={called.has(number) ? `Editar pedra ${number}` : `Lançar pedra ${number}`}
            onClick={() => onPick(number)}
          >
            {number}
          </button>
        ) : (
          <span key={number} className={className}>
            {number}
          </span>
        );
      })}
    </div>
  );
}
