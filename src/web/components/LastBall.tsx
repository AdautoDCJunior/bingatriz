import bia from '../assets/bia-crown.webp';
import { Ball } from './Ball';

interface Props {
  drawn: number[];
  total: number;
  onEdit?: (number: number) => void;
}

export function LastBall({ drawn, total, onEdit }: Props) {
  const last = drawn.at(-1);
  if (last === undefined) {
    return (
      <section className="last-ball">
        <img src={bia} alt="" width="440" height="513" />
        <p className="waiting">Esperando a primeira pedra…</p>
      </section>
    );
  }
  const previous = drawn.slice(-5, -1).reverse();

  return (
    <section className="last-ball" aria-live="polite">
      <div className="last-ball-main" key={`${drawn.length}-${last}`}>
        {onEdit ? (
          <button className="ball-button" aria-label={`Corrigir última pedra, ${last}`} onClick={() => onEdit(last)}>
            <Ball number={last} total={total} size="large" />
          </button>
        ) : (
          <Ball number={last} total={total} size="large" />
        )}
      </div>
      <div className="last-ball-side">
        <p>
          Última pedra <span>{drawn.length}ª de {total}</span>
        </p>
        <div className="previous" aria-label="Pedras anteriores">
          {previous.map((number) => (
            <Ball key={number} number={number} total={total} />
          ))}
        </div>
      </div>
    </section>
  );
}
