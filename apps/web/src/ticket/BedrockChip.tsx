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

  return (
    <>
      <button
        type="button"
        data-testid="ticket-bedrock-chip"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {bedrockChipText(report)}
      </button>
      {expanded && (
        <>
          {inputText !== null && <pre data-testid="ticket-bedrock-input">{inputText}</pre>}
          <p>
            {COPY.modelPrefix}
            {wording.modelId} · {String(wording.ms)} ms
          </p>
        </>
      )}
    </>
  );
}
