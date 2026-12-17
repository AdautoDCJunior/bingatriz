import { ballLetter, columnOf } from '../../shared/bingo';

interface Props {
  number: number;
  total: number;
  size?: 'small' | 'large';
}

export function Ball({ number, total, size = 'small' }: Props) {
  return (
    <span className={`ball ${size} tone-${columnOf(number, total) % 5}`}>
      <span className="ball-face">
        {ballLetter(number, total) && <small>{ballLetter(number, total)}</small>}
        {number}
      </span>
    </span>
  );
}
