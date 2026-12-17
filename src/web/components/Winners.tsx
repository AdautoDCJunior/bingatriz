import type { ClaimView } from '../../shared/types';
import crown from '../assets/crown.webp';
import { plural } from '../labels';

export function Winners({ claims }: { claims: ClaimView[] }) {
  return (
    <ol className="winners">
      {claims.map((claim, index) => (
        <li key={claim.userId}>
          {index === 0 ? <img src={crown} alt="1º" width="36" height="36" /> : <b>{index + 1}º</b>}
          <span>{claim.name}</span>
          <small>com {plural(claim.drawnCount, 'pedra', 'pedras')}</small>
        </li>
      ))}
    </ol>
  );
}
