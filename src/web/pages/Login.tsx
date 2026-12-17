import { type FormEvent, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { UserView } from '../../shared/types';
import { ApiError, api, errorMessage } from '../api';
import logo from '../assets/logo.webp';

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  const split = digits.length > 10 ? 7 : 6;
  const tail = digits.length > split ? `-${digits.slice(split)}` : '';
  return `(${digits.slice(0, 2)}) ${digits.slice(2, split)}${tail}`;
}

export function Login({ onEnter }: { onEnter: (user: UserView) => void }) {
  const invited = useLocation().pathname.startsWith('/sala/');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onEnter(
        isNew
          ? await api<UserView>('/register', 'POST', { name, phone })
          : await api<UserView>('/login', 'POST', { phone }),
      );
    } catch (cause) {
      if (!isNew && cause instanceof ApiError && cause.status === 404) setIsNew(true);
      else setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <main className={`page narrow centered login ${isNew ? 'signup' : ''}`}>
      <h1 className="logo">
        <img src={logo} alt="Bingatriz" width="760" height="760" />
      </h1>
      <p className="lead">
        {invited
          ? 'Você recebeu um convite! Entre com o seu telefone para ver a sala.'
          : 'As pedras do bingo na sua tela, mesmo quando ninguém escuta nada.'}
      </p>
      <form className="sheet form" onSubmit={submit}>
        <label>
          Telefone
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="(11) 91234-5678"
            value={phone}
            onChange={(event) => {
              setPhone(formatPhone(event.target.value));
              setIsNew(false);
            }}
            required
          />
        </label>
        {isNew && (
          <label>
            Primeira vez por aqui! Como é o seu nome?
            <input
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={40}
              required
              autoFocus
            />
          </label>
        )}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        <button className="button" disabled={busy}>
          {isNew ? 'Criar cadastro' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
