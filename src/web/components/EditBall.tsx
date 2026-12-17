import { useState } from 'react';
import { columnOf } from '../../shared/bingo';
import { api, errorMessage } from '../api';
import { Dialog } from './Dialog';

interface Props {
  code: string;
  number: number;
  total: number;
  drawn: number[];
  onClose: () => void;
}

export function EditBall({ code, number, total, drawn, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const available = Array.from({ length: total }, (_, index) => index + 1).filter((item) => !drawn.includes(item));

  async function run(method: 'PUT' | 'DELETE', body?: { number: number }) {
    setBusy(true);
    setError('');
    try {
      await api(`/rooms/${code}/drawn/${number}`, method, body);
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Corrigir a pedra ${number}`} onClose={onClose}>
      <p className="hint">Toque na pedra certa para trocar.</p>
      <div className="swap">
        <div className="board">
          {available.map((item) => (
            <button
              key={item}
              className={`board-cell tone-${columnOf(item, total) % 5}`}
              aria-label={`Trocar por ${item}`}
              disabled={busy}
              onClick={() => run('PUT', { number: item })}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <div className="pair">
        <button className="button ghost" onClick={onClose}>
          Cancelar
        </button>
        <button className="button danger" disabled={busy} onClick={() => run('DELETE')}>
          Tirar a pedra {number}
        </button>
      </div>
    </Dialog>
  );
}
