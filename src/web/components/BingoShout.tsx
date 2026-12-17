import type { ClaimView } from '../../shared/types';
import bia from '../assets/bia-crown.webp';
import { plural } from '../labels';

interface Props {
  claims: ClaimView[];
  isHost: boolean;
  onClose: () => void;
  onFinish: () => void;
}

export function BingoShout({ claims, isHost, onClose, onFinish }: Props) {
  return (
    <div className="shout" role="alertdialog" aria-modal="true" aria-label="Bingo!">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 28 }, (_, index) => (
          <i
            key={index}
            className={`tone-${index % 5}`}
            style={{ left: `${(index * 37) % 100}%`, animationDelay: `${(index % 9) * 0.18}s` }}
          />
        ))}
      </div>
      <img className="shout-portrait" src={bia} alt="" width="440" height="513" />
      <p className="shout-word">BINGO!</p>
      {claims.map((claim) => (
        <p key={claim.userId} className="shout-name">
          {claim.name}
          <small>bateu com {plural(claim.drawnCount, 'pedra', 'pedras')}</small>
        </p>
      ))}
      <div className="stack">
        {isHost && (
          <button className="button" onClick={onFinish}>
            Encerrar a sala
          </button>
        )}
        <button className={`button ${isHost ? 'secondary' : ''}`} onClick={onClose} autoFocus>
          {isHost ? 'Continuar o jogo' : 'Fechar'}
        </button>
      </div>
    </div>
  );
}
