import { plural } from '../labels';

interface Props {
  online: boolean;
  canShout: boolean;
  readyCount: number;
  readyNames: string[];
  isHost: boolean;
  hint: string;
  onShout: () => void;
}

export function GameStatus({ online, canShout, readyCount, readyNames, isHost, hint, onShout }: Props) {
  if (!online) return <p className="status offline">Sem conexão. Tentando voltar…</p>;
  if (canShout) {
    return (
      <button className="status shout-button" onClick={onShout}>
        BINGO!
      </button>
    );
  }
  if (!readyCount) return <p className="status hint">{hint}</p>;
  return (
    <p className="status ready">
      <strong>
        {isHost ? plural(readyCount, 'cartela com bingo', 'cartelas com bingo') : 'Tem cartela com bingo!'}
      </strong>
      <span>{isHost ? `${readyNames.join(', ')}: falta gritar` : 'Falta alguém marcar e gritar'}</span>
    </p>
  );
}
