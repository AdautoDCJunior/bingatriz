import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { InviteView } from '../../shared/types';
import { api, errorMessage } from '../api';
import bia from '../assets/bia.webp';
import { rulesLabel } from '../labels';

export function Invite({ invite, onJoined }: { invite: InviteView; onJoined: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function join(asViewer: boolean) {
    setBusy(true);
    setError('');
    try {
      await api(`/rooms/${invite.code}/join`, 'POST', { asViewer });
      await onJoined();
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  const finished = invite.status === 'finished';
  const full = invite.guestCount >= invite.maxGuests;

  return (
    <main className="page narrow centered invite">
      <img className="portrait" src={bia} alt="" width="440" height="492" />
      <div className="sheet">
        <h1>
          {finished ? (
            <>A sala “{invite.name}” já foi encerrada</>
          ) : (
            <>Quer participar da sala “{invite.name}”?</>
          )}
        </h1>
        <p className="invite-host">Sala criada por {invite.hostName}</p>
        {!finished && (
          <p className="invite-rules">
            {rulesLabel(invite.totalNumbers, invite.patterns)}
            <br />
            {invite.guestCount} de {invite.maxGuests} lugares ocupados
          </p>
        )}
        {full && !finished && <p className="notice error">A sala está cheia.</p>}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        <div className="stack">
          {!finished && !full && (
            <>
              <button className="button" disabled={busy} onClick={() => join(false)}>
                Quero jogar
              </button>
              <button className="button secondary" disabled={busy} onClick={() => join(true)}>
                Só acompanhar as pedras
              </button>
            </>
          )}
          <Link to="/" className="button ghost">
            {finished || full ? 'Voltar ao menu' : 'Não, voltar ao menu'}
          </Link>
        </div>
      </div>
    </main>
  );
}
