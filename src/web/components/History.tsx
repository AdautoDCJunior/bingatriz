import { Ball } from './Ball';

interface Props {
  drawn: number[];
  total: number;
  onEdit?: (number: number) => void;
}

export function History({ drawn, total, onEdit }: Props) {
  if (!drawn.length) return <p className="empty">Nenhuma pedra saiu ainda.</p>;
  return (
    <ol className="history">
      {drawn.map((number) => (
        <li key={number}>
          {onEdit ? (
            <button aria-label={`Editar pedra ${number}`} onClick={() => onEdit(number)}>
              <Ball number={number} total={total} />
            </button>
          ) : (
            <Ball number={number} total={total} />
          )}
        </li>
      ))}
    </ol>
  );
}
