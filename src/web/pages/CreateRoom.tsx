import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MAX_TOTAL, MIN_TOTAL, type Pattern, isTraditional } from '../../shared/bingo';
import type { CreateRoomInput } from '../../shared/types';
import { api, errorMessage } from '../api';
import { patternLabels } from '../labels';

const LINE_PATTERNS: Pattern[] = ['row', 'column', 'diagonal'];
const PRESETS = [
  { total: 75, label: '75 números', detail: 'Cartela 5x5' },
  { total: 90, label: '90 números', detail: 'Cartela 3x9' },
];

export function CreateRoom() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [maxGuests, setMaxGuests] = useState('30');
  const [preset, setPreset] = useState<number | null>(75);
  const [customTotal, setCustomTotal] = useState('50');
  const [patterns, setPatterns] = useState<Pattern[]>(['full']);
  const [hostPlays, setHostPlays] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const totalNumbers = preset ?? Number(customTotal);
  const linePatterns = isTraditional(totalNumbers) ? LINE_PATTERNS.slice(0, 1) : LINE_PATTERNS;
  const chosen = patterns.filter((pattern) => pattern === 'full' || linePatterns.includes(pattern));

  function togglePattern(pattern: Pattern) {
    if (pattern === 'full') return setPatterns(['full']);
    const lines = chosen.filter((item) => item !== 'full');
    setPatterns(lines.includes(pattern) ? lines.filter((item) => item !== pattern) : [...lines, pattern]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const input: CreateRoomInput = {
      name,
      maxGuests: Number(maxGuests),
      totalNumbers,
      patterns: chosen,
      hostPlays,
    };
    try {
      const { code } = await api<{ code: string }>('/rooms', 'POST', input);
      navigate(`/sala/${code}`, { replace: true });
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <main className="page narrow">
      <h1>Nova sala</h1>
      <form className="sheet form" onSubmit={submit}>
        <label>
          Nome da sala
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Bingo da família"
            minLength={2}
            maxLength={40}
            required
          />
        </label>
        <label>
          Quantas pessoas podem entrar
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={500}
            value={maxGuests}
            onChange={(event) => setMaxGuests(event.target.value)}
            required
          />
          <small>Sem contar você.</small>
        </label>
        <fieldset>
          <legend>Quantidade de números</legend>
          <div className="choices">
            {PRESETS.map(({ total, label, detail }) => (
              <label key={total} className="choice">
                <input type="radio" name="total" checked={preset === total} onChange={() => setPreset(total)} />
                <span>
                  {label}
                  <small>{detail}</small>
                </span>
              </label>
            ))}
            <label className="choice">
              <input type="radio" name="total" checked={preset === null} onChange={() => setPreset(null)} />
              <span>
                Outra
                <small>
                  De {MIN_TOTAL} a {MAX_TOTAL}
                </small>
              </span>
            </label>
          </div>
          {preset === null && (
            <input
              type="number"
              inputMode="numeric"
              aria-label="Quantidade de números"
              min={MIN_TOTAL}
              max={MAX_TOTAL}
              value={customTotal}
              onChange={(event) => setCustomTotal(event.target.value)}
              required
            />
          )}
        </fieldset>
        <fieldset>
          <legend>O que vale bingo</legend>
          <div className="choices">
            {[...linePatterns, 'full' as const].map((pattern) => (
              <label key={pattern} className="choice">
                <input
                  type="checkbox"
                  checked={chosen.includes(pattern)}
                  onChange={() => togglePattern(pattern)}
                />
                <span>{patternLabels[pattern]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="switch">
          <input type="checkbox" checked={hostPlays} onChange={(event) => setHostPlays(event.target.checked)} />
          Também quero uma cartela para jogar
        </label>
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        <button className="button" disabled={busy || !chosen.length}>
          Criar sala
        </button>
      </form>
    </main>
  );
}
