import type { HonestCard as HonestCardData } from '@btm/shared';
import { factLines } from './causes.ts';

export interface HonestCardProps {
  card: HonestCardData;
}

export function HonestCard({ card }: HonestCardProps) {
  const facts = factLines(card);
  return (
    <section data-testid="honest-card">
      <h3>{card.title}</h3>
      {card.lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      {facts.length > 0 && (
        <ul>
          {facts.map((fact, i) => (
            <li key={i}>{fact}</li>
          ))}
        </ul>
      )}
      <p>{card.nextStep}</p>
    </section>
  );
}
