import { useState } from 'react';
import type { CauseReport } from '@btm/shared';
import { COPY } from '../copy.ts';
import { bedrockChipText, bedrockInputText } from './causes.ts';

export interface BedrockChipProps {
  report: CauseReport;
}

export function BedrockChip({ report }: BedrockChipProps) {
  const [expanded, setExpanded] = useState(false);
  const wording = report.wording;
  if (wording === null) return null;
  const inputText = bedrockInputText(report);
  const chipText = bedrockChipText(report);

  return (
    <>
      <button
        type="button"
        className="btm-chip"
        data-testid="ticket-bedrock-chip"
        aria-label={chipText}
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {chipText}
      </button>
      {expanded && (
        <>
          {inputText !== null && <pre className="btm-code" data-testid="ticket-bedrock-input">{inputText}</pre>}
          <p className="btm-muted btm-model">
            {COPY.modelPrefix}
            {wording.modelId} · {String(wording.ms)} ms
          </p>
        </>
      )}
    </>
  );
}
