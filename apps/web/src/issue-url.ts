import { GITHUB_REPO, describe, permalink, stepText } from '@btm/shared';
import type { Ticket } from '@btm/shared';

const MAX_ISSUE_URL_LENGTH = 7500;

function buildBody(ticket: Ticket, pageUrl: string, repo: string | undefined, droppedCount: number): string {
  const { capsule, episode, analysis } = ticket;
  const lines: string[] = [
    'Captured by Bug Time Machine. Fingerprints and counts only, no personal data.',
    '',
    `**Signature:** \`${capsule.signature}\``,
    `**Where it failed:** ${permalink(capsule.site, capsule.gitSha, repo) ?? 'unknown'}`,
    `**Ticket:** ${pageUrl}#/ticket/${ticket.id}`,
    '',
    '**Input fingerprints**',
    ...Object.entries(capsule.fingerprints).map(([path, fp]) => `- \`${path}\`: ${describe(fp)}`),
    '',
    '**Steps (oldest first)**',
  ];

  if (episode === null) {
    lines.push('No steps were sent.');
  } else {
    if (droppedCount > 0) {
      lines.push(`(${String(droppedCount)} older steps omitted)`);
    }
    const kept = episode.steps.slice(droppedCount);
    for (const [i, step] of kept.entries()) {
      lines.push(`${String(droppedCount + i + 1)}. ${stepText(step)}`);
    }
  }

  lines.push('');
  lines.push(`**Possible causes:** ${analysis !== null ? analysis.verdictText : 'Not analysed yet.'}`);
  if (analysis !== null) {
    for (const sentence of analysis.headline) {
      lines.push(`- ${sentence}`);
    }
  }

  lines.push('');
  lines.push('**Replay on a laptop**');
  lines.push(`npm run btm -- pull ${ticket.id}`);
  lines.push(`npm run btm -- replay ${ticket.id}`);

  return lines.join('\n');
}

export function issueUrl(ticket: Ticket, pageUrl: string, repo?: string): string {
  const repoSlug = repo ?? GITHUB_REPO;
  const title = `BTM: ${ticket.capsule.signature}`;
  const encodedTitle = encodeURIComponent(title);
  const totalSteps = ticket.episode?.steps.length ?? 0;

  let dropped = 0;
  let url = `https://github.com/${repoSlug}/issues/new?title=${encodedTitle}&body=${encodeURIComponent(buildBody(ticket, pageUrl, repo, dropped))}`;

  while (url.length > MAX_ISSUE_URL_LENGTH && dropped < totalSteps) {
    dropped += 1;
    url = `https://github.com/${repoSlug}/issues/new?title=${encodedTitle}&body=${encodeURIComponent(buildBody(ticket, pageUrl, repo, dropped))}`;
  }

  return url;
}
