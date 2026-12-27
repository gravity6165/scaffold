import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const MAX_LINES = 280;
const cwd = process.cwd();

function runGit(args) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  } catch (err) {
    return `unavailable: ${err.message.split('\n')[0]}`;
  }
}

function readProgress() {
  const p = path.join(cwd, 'overnight-lab', 'progress.json');
  if (!fs.existsSync(p)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

const progress = readProgress();
const branch = runGit(['rev-parse', '--abbrev-ref', 'HEAD']);
const headSha = runGit(['rev-parse', '--short', 'HEAD']);
const gitLog = runGit(['log', '-n', '5', '--oneline']);
const worktreeDiffStat = runGit(['diff', '--stat']) || '(clean)';
const baseRef = progress?.baseRef || 'master';
const baseDiffStat = runGit(['diff', '--stat', `${baseRef}..HEAD`]) || '(no committed diff vs baseRef)';

const lines = [
  '# RSI Handoff Snapshot',
  '',
  `- Worktree: \`${cwd}\``,
  `- Branch: \`${branch}\` (HEAD \`${headSha}\`)`,
  `- BaseRef: \`${baseRef}\``
];

if (progress) {
  lines.push(`- Phase / Round: \`${progress.phase}\` | round \`${progress.round}/${progress.maxRounds}\``);
  lines.push(`- Last Green Commit: \`${progress.lastGreenCommit}\``);
  const cb = progress.circuitBreaker || {};
  lines.push(`- Circuit Breaker: consecutiveFailures=\`${cb.currentConsecutiveFailures ?? 0}/${cb.maxConsecutiveFailures ?? 3}\` tripped=\`${Boolean(cb.tripped)}\` lastFailingGate=\`${cb.lastFailingGate ?? 'none'}\``);
  lines.push('', '## Phase Status');
  for (const [k, v] of Object.entries(progress.phases || {})) {
    lines.push(`- ${k}: ${v.status} (passes=${Boolean(v.passes)}) - ${v.name}`);
  }
  lines.push('', '## Current Phase Items');
  for (const item of progress.items || []) {
    lines.push(`- [${item.passes ? 'x' : ' '}] ${item.id}: ${item.title}`);
  }
} else {
  lines.push('- Progress: `overnight-lab/progress.json` missing');
}

lines.push(
  '',
  '## Recent Commits (git log -n 5 --oneline)',
  '```',
  gitLog,
  '```',
  '',
  '## Diff Stat vs BaseRef',
  '```',
  baseDiffStat,
  '```',
  '',
  '## Working Tree Diff Stat',
  '```',
  worktreeDiffStat,
  '```'
);

const output = lines.length > MAX_LINES
  ? [...lines.slice(0, MAX_LINES - 1), `... (truncated to ${MAX_LINES} lines)`]
  : lines;

console.log(output.join('\n'));
