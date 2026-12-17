import { type Pattern, isTraditional } from '../shared/bingo';
import type { Role } from '../shared/types';

export const patternLabels: Record<Pattern, string> = {
  row: 'Linha',
  column: 'Coluna',
  diagonal: 'Diagonal',
  full: 'Cartela cheia',
};

export const roleLabels: Record<Role, string> = {
  host: 'Comanda a sala',
  player: 'Joga',
  viewer: 'Acompanha',
};

export function rulesLabel(totalNumbers: number, patterns: Pattern[]) {
  const size = isTraditional(totalNumbers) ? '3x9' : '5x5';
  const wins = patterns.map((pattern) => patternLabels[pattern].toLowerCase()).join(', ');
  return `${totalNumbers} números · cartela ${size} · vale ${wins}`;
}

export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}
