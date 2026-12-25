import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PAGE_EXTS = new Set(['.tsx', '.jsx', '.ts', '.js', '.vue', '.mjs']);

function walkPages(dir, acc = []) {
  if (!fs.existsSync(dir)) {
    return acc;
  }
  const stat = fs.statSync(dir);
  if (stat.isFile()) {
    if (PAGE_EXTS.has(path.extname(dir))) {
      acc.push(dir);
    }
    return acc;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.next' || entry.name === 'out') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkPages(full, acc);
    } else if (PAGE_EXTS.has(path.extname(entry.name))) {
      acc.push(full);
    }
  }
  return acc;
}

function inferArchetype(filePath, detectedFamilies) {
  const base = path.basename(filePath).toLowerCase();
  if (base.includes('workspace') || base.includes('launcher') || base.includes('workbench')) {
    return 'launcher';
  }
  if (base.includes('inbox') || base.includes('approval') || base.includes('todo')) {
    return 'inbox';
  }
  if (base.includes('insight') || base.includes('analytic') || base.includes('dashboard') || base.includes('report')) {
    return 'analytics';
  }
  if (base.includes('detail') || base.includes('entity') || base.includes('verify')) {
    return 'detail';
  }
  if (base.includes('form') || base.includes('checkin') || base.includes('capture') || base.includes('wizard')) {
    return 'form';
  }
  if (detectedFamilies.includes('tile-grid')) {
    return 'launcher';
  }
  if (detectedFamilies.includes('form-inputs')) {
    return 'form';
  }
  if (detectedFamilies.includes('kpi-cards')) {
    return 'analytics';
  }
  return 'unknown';
}

export function scanIaDirectory(targetDir, rules) {
  const markersByFamily = rules.widgetFamilyMarkers || {};
  const archetypeMap = new Map((rules.archetypes || []).map((a) => [a.id, a]));
  const files = walkPages(targetDir).sort();
  const screens = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const matchedFamilies = [];
    const matchedMarkers = {};

    for (const [family, markers] of Object.entries(markersByFamily)) {
      const hits = markers.filter((marker) => content.includes(marker));
      if (hits.length > 0) {
        matchedFamilies.push(family);
        matchedMarkers[family] = hits;
      }
    }

    const inferredArchetype = inferArchetype(file, matchedFamilies);
    const rule = archetypeMap.get(inferredArchetype);
    const maxFamilies = inferredArchetype === 'launcher'
      ? (rules.workbenchLauncher?.maxDistinctWidgetFamilies ?? 1)
      : (rule?.maxDistinctWidgetFamilies ?? 2);

    const forbiddenHits = rule
      ? matchedFamilies.filter((fam) => (rule.forbiddenWidgetFamilies || []).includes(fam))
      : [];

    const srpViolation = matchedFamilies.length > maxFamilies || forbiddenHits.length > 0;
    const reasons = [];
    if (matchedFamilies.length > maxFamilies) {
      reasons.push(`distinctWidgetFamilies=${matchedFamilies.length} exceeds max=${maxFamilies}`);
    }
    if (forbiddenHits.length > 0) {
      reasons.push(`forbidden families for ${inferredArchetype}: ${forbiddenHits.join(', ')}`);
    }

    screens.push({
      file: path.relative(process.cwd(), file).replace(/\\/g, '/'),
      inferredArchetype,
      distinctWidgetFamilies: matchedFamilies.length,
      widgetFamilies: matchedFamilies,
      matchedMarkers,
      maxAllowedFamilies: maxFamilies,
      forbiddenFamiliesHit: forbiddenHits,
      srpViolation,
      reasons
    });
  }

  const violatingCount = screens.filter((s) => s.srpViolation).length;
  return {
    tool: 'mine-ia-structure',
    schema: 'demo-factory.ia-structure-report.v1',
    scannedAt: new Date().toISOString(),
    targetDir: targetDir.replace(/\\/g, '/'),
    totalScreens: screens.length,
    violatingScreens: violatingCount,
    screens
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out');
  const outPath = outIdx >= 0 ? args[outIdx + 1] : null;
  const positional = args.filter((arg, idx) => arg !== '--out' && (outIdx < 0 || idx !== outIdx + 1));
  const targetDir = positional[0] || 'apps/h5-mobile/src/views';
  const root = process.cwd();
  const rulesPath = path.join(root, 'design-knowledge/ia-srp-rules.json');
  const rules = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
  const report = scanIaDirectory(path.resolve(root, targetDir), rules);
  const json = JSON.stringify(report, null, 2);

  if (outPath) {
    const absOut = path.resolve(root, outPath);
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, json, 'utf8');
  }

  console.log(json);
}
