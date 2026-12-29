import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const asJson = process.argv.includes('--json');

function runNodeScript(relPath) {
  const fullPath = path.join(root, relPath);
  const start = Date.now();
  if (!fs.existsSync(fullPath)) {
    return {
      id: relPath,
      ok: false,
      exitCode: -1,
      durationMs: Date.now() - start,
      summary: 'MISSING'
    };
  }
  try {
    const out = execFileSync(process.execPath, [fullPath], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const lines = out.trim().split('\n').filter(Boolean);
    const summaryLine = lines.find((line) => line.startsWith('SUMMARY ')) || lines.find((line) => line.startsWith('PASS ')) || lines[lines.length - 1] || 'OK';
    return {
      id: relPath,
      ok: true,
      exitCode: 0,
      durationMs: Date.now() - start,
      summary: summaryLine.trim()
    };
  } catch (err) {
    const combined = `${err.stdout || ''}\n${err.stderr || ''}`.trim().split('\n').filter(Boolean);
    const summaryLine = combined.find((line) => line.startsWith('FAIL ') || line.includes('VIOLATION')) || combined[combined.length - 1] || err.message;
    return {
      id: relPath,
      ok: false,
      exitCode: typeof err.status === 'number' ? err.status : 1,
      durationMs: Date.now() - start,
      summary: summaryLine.trim()
    };
  }
}

function checkFile(relPath) {
  const fullPath = path.join(root, relPath);
  const exists = fs.existsSync(fullPath);
  let bytes = 0;
  if (exists) {
    bytes = fs.statSync(fullPath).size;
  }
  return {
    id: relPath,
    ok: exists && bytes > 0,
    bytes,
    summary: exists && bytes > 0 ? `PRESENT (${bytes}B)` : 'MISSING'
  };
}

function extractNumber(text, pattern) {
  const match = text.match(pattern);
  return match ? Number(match[1]) : null;
}

const totalStart = Date.now();

const probes = {
  blueprints: runNodeScript('scripts/verify-domain-blueprints.mjs'),
  modelingSrp: runNodeScript('scripts/verify-domain-modeling-srp.mjs'),
  seedPurity: runNodeScript('scripts/verify-seed-domain-purity.mjs'),
  noComments: runNodeScript('scripts/verify-no-comments.mjs'),
  hudParity: runNodeScript('scripts/verify-qa-hud-parity.mjs'),
  archetypeParity: runNodeScript('scripts/verify-archetype-runtime-parity.mjs'),
  gateIntegrity: runNodeScript('scripts/verify-gate-integrity.mjs')
};

const files = {
  designPrinciples: checkFile('docs/design-principles.md'),
  goals: checkFile('docs/GOALS.md'),
  formThresholds: checkFile('contracts/form-container-thresholds.json'),
  previewHub: checkFile('scripts/build-preview-hub.mjs')
};

const totalDurationMs = Date.now() - totalStart;

const probeList = Object.values(probes);
const fileList = Object.values(files);
const passedProbes = probeList.filter((item) => item.ok).length;
const passedFiles = fileList.filter((item) => item.ok).length;

const blueprintCount = extractNumber(probes.blueprints.summary, /\((\d+)\s+blueprints/);
const seedChecked = extractNumber(probes.seedPurity.summary, /checked=(\d+)/);
const seedFailed = extractNumber(probes.seedPurity.summary, /failed=(\d+)/);
const cleanFilesCount = extractNumber(probes.noComments.summary, /\((\d+)\s+files clean\)/);
const hudTokens = extractNumber(probes.hudParity.summary, /(\d+)\s+data-testid/);
const gateTotal = extractNumber(probes.gateIntegrity.summary, /total=(\d+)/);
const gateCollected = extractNumber(probes.gateIntegrity.summary, /collected=(\d+)/);
const gateAccepted = extractNumber(probes.gateIntegrity.summary, /accepted=(\d+)/);

const ratioScore = (items, weight) => {
  const passed = items.filter((item) => item.ok).length;
  return Number(((passed / items.length) * weight).toFixed(2));
};

const speedScore = totalDurationMs <= 5000 ? 5 : totalDurationMs <= 10000 ? 3 : 1;

const goals = [
  {
    id: 'G1',
    name: '蓝图一次编译通过率',
    weight: 15,
    score: ratioScore([probes.blueprints, probes.modelingSrp], 15),
    ok: probes.blueprints.ok && probes.modelingSrp.ok,
    detail: `blueprints=${blueprintCount ?? 'n/a'}, srp=${probes.modelingSrp.ok ? 'PASS' : 'FAIL'}`
  },
  {
    id: 'G2',
    name: '权限与状态正确性',
    weight: 20,
    score: ratioScore([probes.gateIntegrity, files.designPrinciples], 20),
    ok: probes.gateIntegrity.ok && files.designPrinciples.ok,
    detail: `gates=${gateCollected ?? 'n/a'}/${gateTotal ?? 'n/a'} (accepted=${gateAccepted ?? 'n/a'})`
  },
  {
    id: 'G3',
    name: '渲染态零污染率',
    weight: 20,
    score: ratioScore([probes.seedPurity, probes.noComments], 20),
    ok: probes.seedPurity.ok && probes.noComments.ok,
    detail: `seedChecked=${seedChecked ?? 'n/a'} failed=${seedFailed ?? 'n/a'}, commentCleanFiles=${cleanFilesCount ?? 'n/a'}`
  },
  {
    id: 'G4',
    name: '模板骨架冻结与形态合规率',
    weight: 15,
    score: ratioScore([probes.archetypeParity, files.formThresholds], 15),
    ok: probes.archetypeParity.ok && files.formThresholds.ok,
    detail: `archetypeParity=${probes.archetypeParity.ok ? 'PASS' : 'FAIL'}, thresholds=${files.formThresholds.ok ? 'OK' : 'MISSING'}`
  },
  {
    id: 'G5',
    name: '双端对称与免刷新联动率',
    weight: 10,
    score: ratioScore([probes.hudParity], 10),
    ok: probes.hudParity.ok,
    detail: `hudParity=${probes.hudParity.ok ? 'PASS' : 'FAIL'}, dataTestIds=${hudTokens ?? 'n/a'}`
  },
  {
    id: 'G6',
    name: '对客自助导览完成度',
    weight: 5,
    score: ratioScore([files.previewHub, files.goals], 5),
    ok: files.previewHub.ok && files.goals.ok,
    detail: `previewHub=${files.previewHub.ok ? 'OK' : 'MISSING'}, goalsDoc=${files.goals.ok ? 'OK' : 'MISSING'}`
  },
  {
    id: 'G7',
    name: '全量门禁全绿率',
    weight: 10,
    score: Number((((passedProbes + passedFiles) / (probeList.length + fileList.length)) * 10).toFixed(2)),
    ok: passedProbes === probeList.length && passedFiles === fileList.length,
    detail: `probes=${passedProbes}/${probeList.length}, files=${passedFiles}/${fileList.length}`
  },
  {
    id: 'G8',
    name: '验证效率',
    weight: 5,
    score: speedScore,
    ok: totalDurationMs <= 10000,
    detail: `durationMs=${totalDurationMs}`
  }
];

const compositeScore = Number(goals.reduce((sum, goal) => sum + goal.score, 0).toFixed(2));
const allOk = passedProbes === probeList.length && passedFiles === fileList.length;

const payload = {
  score: compositeScore,
  maxScore: 100,
  ok: allOk,
  durationMs: totalDurationMs,
  metrics: {
    blueprintCount,
    seedChecked,
    seedFailed,
    cleanFilesCount,
    hudTokens,
    gateTotal,
    gateCollected,
    gateAccepted
  },
  goals,
  probes,
  files
};

if (asJson) {
  console.log(JSON.stringify(payload, null, 2));
  process.exit(allOk ? 0 : 1);
}

console.log(`DEMO HEALTH SCORE: ${compositeScore}/100 (${allOk ? 'PASS' : 'FAIL'}, ${totalDurationMs}ms)`);
console.log('');
console.log('Goal | Weight | Score | Status | Detail');
console.log('---- | ------ | ----- | ------ | ------');
for (const goal of goals) {
  const status = goal.ok ? 'PASS' : 'FAIL';
  console.log(`${goal.id}   | ${String(goal.weight).padStart(6)} | ${goal.score.toFixed(2).padStart(5)} | ${status.padEnd(6)} | ${goal.detail}`);
}
console.log('');
console.log('Probes:');
for (const probe of probeList) {
  console.log(`- [${probe.ok ? 'PASS' : 'FAIL'}] ${probe.id} (${probe.durationMs}ms) :: ${probe.summary}`);
}
console.log('Files:');
for (const file of fileList) {
  console.log(`- [${file.ok ? 'PASS' : 'FAIL'}] ${file.id} :: ${file.summary}`);
}

process.exit(allOk ? 0 : 1);
