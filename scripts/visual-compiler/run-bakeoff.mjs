import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const target = process.argv[2] || 'workspace';
const outDir = path.join(root, 'artifacts', 'visual-compiler', target);
const renderScript = path.join(root, 'scripts', 'visual-compiler', 'render-candidates.mjs');
const analyzeScript = path.join(root, 'scripts', 'visual-compiler', 'analyze-screenshot.py');

const renderRaw = execFileSync('node', [renderScript, target, '--baseline'], {
  cwd: root,
  encoding: 'utf8'
});
const renderInfo = JSON.parse(renderRaw);

const pngs = renderInfo.rendered.filter((p) => fs.existsSync(p));
if (pngs.length === 0) {
  throw new Error(`No PNG screenshots rendered in ${outDir}`);
}

const probeRaw = execFileSync('python3', [analyzeScript, ...pngs], {
  cwd: root,
  encoding: 'utf8'
});
const probeParsed = JSON.parse(probeRaw);
const entries = Array.isArray(probeParsed) ? probeParsed : [probeParsed];

const scorecard = {
  target,
  generatedAt: new Date().toISOString(),
  results: entries.map((item) => ({
    name: path.basename(item.file, '.png'),
    ...item
  }))
};

const scorecardPath = path.join(outDir, 'scorecard.json');
fs.writeFileSync(scorecardPath, JSON.stringify(scorecard, null, 2), 'utf8');

const pad = (val, len) => String(val).padEnd(len, ' ');
console.log(
  [
    pad('CANDIDATE', 22),
    pad('SCORE', 7),
    pad('WS', 8),
    pad('BRAND%', 8),
    pad('DIV', 5),
    pad('VOID', 8),
    pad('DELTA', 7)
  ].join(' ')
);
console.log('-'.repeat(72));
for (const row of scorecard.results) {
  console.log(
    [
      pad(row.name, 22),
      pad(row.overallScore, 7),
      pad(row.whitespaceRatio.toFixed(3), 8),
      pad(`${row.brandColorAreaPct.toFixed(2)}%`, 8),
      pad(row.iconPaletteDiversity, 5),
      pad(row.orphanVoidScore.toFixed(3), 8),
      pad(row.cardCanvasLuminanceDelta.toFixed(2), 7)
    ].join(' ')
  );
}
console.log(`\nSaved scorecard: ${scorecardPath}`);
