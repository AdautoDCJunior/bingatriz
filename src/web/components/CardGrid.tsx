import { type Card, FREE, isTraditional } from '../../shared/bingo';

interface Props {
  card: Card;
  total: number;
  drawn: number[];
  marks: number[];
  onToggle?: (number: number, marked: boolean) => void;
}

export function CardGrid({ card, total, drawn, marks, onToggle }: Props) {
  const traditional = isTraditional(total);

  return (
    <div className={`card ${traditional ? 'traditional' : 'classic'}`}>
      {!traditional &&
        [...'BINGO'].map((letter, column) => (
          <span key={letter} className={`card-letter tone-${column}`}>
            {letter}
          </span>
        ))}
      {card.flat().map((cell, index) => {
        if (cell === null) return <span key={index} className="cell blank" />;
        if (cell === FREE) {
          return (
            <span key={index} className="cell free" aria-label="Centro livre">
              ★
            </span>
          );
        }
        const called = drawn.includes(cell);
        const marked = called && marks.includes(cell);
        const status = marked ? 'marcado' : called ? 'já saiu, toque para marcar' : 'ainda não saiu';
        return (
          <button
            key={index}
            className={`cell ${marked ? 'marked' : called ? 'called' : ''}`}
            aria-pressed={marked}
            aria-label={`${cell}, ${status}`}
            disabled={!onToggle || !called}
            onClick={() => onToggle?.(cell, !marked)}
          >
            {cell}
          </button>
        );
      })}
    </div>
  );
}
