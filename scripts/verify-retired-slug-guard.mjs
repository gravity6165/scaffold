import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SELF_BASENAME = path.basename(__filename);

export function loadRetiredSlugs(rootDir = ROOT) {
  const usedPath = path.join(rootDir, 'overnight-lab', 'used-domains.json');
  if (!fs.existsSync(usedPath)) {
    return [];
  }
  const parsed = JSON.parse(fs.readFileSync(usedPath, 'utf8'));
  const domains = Array.isArray(parsed?.domains) ? parsed.domains : [];
  return domains
    .map((entry) => String(entry?.slug || '').trim())
    .filter((slug) => slug.length > 0);
}

export function scanContentForRetiredBlueprintPaths(content, retiredSlugs) {
  const hits = [];
  const lines = String(content || '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const slug of retiredSlugs) {
      const escaped = slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?:^|[^a-z0-9-])${escaped}\\.blueprint\\.json(?:$|[^a-z0-9-])`, 'i');
      if (re.test(line)) {
        hits.push({ line: i + 1, slug, snippet: line.trim() });
      }
    }
  }
  return hits;
}

export function checkPrCiDynamicProbe(workflowContent) {
  const text = String(workflowContent || '');
  const globRe = new RegExp('overnight-lab/blind-tests/' + '\\*' + '\\.blueprint\\.json');
  const hardcodedRe = new RegExp('--blueprint\\s+["\x27]?(?:blueprints|overnight-lab/blind-tests)/[a-z0-9-]+\\.blueprint\\.json["\x27]?', 'i');
  const hasDynamicGlob = globRe.test(text);
  const hasProbeSelection = /PROBE_BP=/.test(text) && /--blueprint\s+"\$PROBE_BP"/.test(text);
  const hasHardcodedBlueprintArg = hardcodedRe.test(text);
  return {
    ok: hasDynamicGlob && hasProbeSelection && !hasHardcodedBlueprintArg,
    hasDynamicGlob,
    hasProbeSelection,
    hasHardcodedBlueprintArg
  };
}

function collectTargetFiles(rootDir) {
  const files = [];
  const workflowsDir = path.join(rootDir, '.github', 'workflows');
  if (fs.existsSync(workflowsDir)) {
    for (const entry of fs.readdirSync(workflowsDir)) {
      if (entry.endsWith('.yml') || entry.endsWith('.yaml')) {
        files.push(path.join(workflowsDir, entry));
      }
    }
  }
  const scriptsDir = path.join(rootDir, 'scripts');
  if (fs.existsSync(scriptsDir)) {
    for (const entry of fs.readdirSync(scriptsDir)) {
      if (entry === SELF_BASENAME) continue;
      if (entry.endsWith('.mjs') || entry.endsWith('.js')) {
        files.push(path.join(scriptsDir, entry));
      }
    }
  }
  return files.sort();
}

export function checkActiveBlindTestsAgainstRetired(rootDir, retiredSlugs) {
  const retiredSet = new Set((retiredSlugs || []).map((s) => String(s || '').trim().toLowerCase()).filter(Boolean));
  const btDir = path.join(rootDir, 'overnight-lab', 'blind-tests');
  if (!fs.existsSync(btDir) || retiredSet.size === 0) {
    return [];
  }
  const errors = [];
  for (const entry of fs.readdirSync(btDir).sort()) {
    if (!entry.endsWith('.blueprint.json')) continue;
    const fileSlug = entry.replace(/\.blueprint\.json$/i, '').toLowerCase();
    if (retiredSet.has(fileSlug)) {
      errors.push(
        `overnight-lab/blind-tests/${entry} uses retired slug "${fileSlug}" from overnight-lab/used-domains.json — delete the old blueprint and rotate in a fresh domain`
      );
      continue;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(btDir, entry), 'utf8'));
      const bpId = String(parsed?.id || '').trim().toLowerCase();
      if (bpId && retiredSet.has(bpId)) {
        errors.push(
          `overnight-lab/blind-tests/${entry} declares retired id "${bpId}" from overnight-lab/used-domains.json — rotate in a fresh domain`
        );
      }
    } catch {
    }
  }
  return errors;
}

export function runRetiredSlugGuard(rootDir = ROOT) {
  const retiredSlugs = loadRetiredSlugs(rootDir);
  if (retiredSlugs.length === 0) {
    return { ok: false, errors: ['No retired slugs loaded from overnight-lab/used-domains.json'], scannedCount: 0, retiredCount: 0 };
  }
  const files = collectTargetFiles(rootDir);
  const errors = [];
  for (const filePath of files) {
    const rel = path.relative(rootDir, filePath).split(path.sep).join('/');
    const content = fs.readFileSync(filePath, 'utf8');
    const hits = scanContentForRetiredBlueprintPaths(content, retiredSlugs);
    for (const hit of hits) {
      errors.push(`${rel}:${hit.line} hardcodes retired blueprint "${hit.slug}.blueprint.json"`);
    }
  }
  errors.push(...checkActiveBlindTestsAgainstRetired(rootDir, retiredSlugs));
  const prCiPath = path.join(rootDir, '.github', 'workflows', 'pr-ci-gate.yml');
  if (!fs.existsSync(prCiPath)) {
    errors.push('.github/workflows/pr-ci-gate.yml is missing');
  } else {
    const probeCheck = checkPrCiDynamicProbe(fs.readFileSync(prCiPath, 'utf8'));
    if (!probeCheck.ok) {
      errors.push(
        `.github/workflows/pr-ci-gate.yml dynamic probe check failed (glob=${probeCheck.hasDynamicGlob} selection=${probeCheck.hasProbeSelection} hardcoded=${probeCheck.hasHardcodedBlueprintArg})`
      );
    }
  }
  return {
    ok: errors.length === 0,
    errors,
    scannedCount: files.length,
    retiredCount: retiredSlugs.length
  };
}

function runSelfTest() {
  const probeSlugs = ['agri-supply-trace', 'news-cms'];
  const redRetiredHits = scanContentForRetiredBlueprintPaths(
    'node scripts/instantiate-demo.mjs --blueprint blueprints/agri-supply-trace.blueprint.json --out /tmp/out',
    probeSlugs
  );
  const redRetiredOk = redRetiredHits.length === 1 && redRetiredHits[0].slug === 'agri-supply-trace';
  const greenRetiredHits = scanContentForRetiredBlueprintPaths(
    'const label = detectInstanceDomain("agri-supply-trace");\nnode scripts/instantiate-demo.mjs --blueprint "$PROBE_BP"',
    probeSlugs
  );
  const greenRetiredOk = greenRetiredHits.length === 0;
  const redCiProbe = checkPrCiDynamicProbe(
    'node scripts/instantiate-demo.mjs --blueprint blueprints/agri-supply-trace.blueprint.json --out /tmp/probe'
  );
  const greenCiProbe = checkPrCiDynamicProbe(
    'BLUEPRINTS=(overnight-lab/blind-tests/*.blueprint.json)\nPROBE_BP="${BLUEPRINTS[0]}"\nnode scripts/instantiate-demo.mjs --blueprint "$PROBE_BP" --out /tmp/probe'
  );
  const tmpDir = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'retired-slug-st-'));
  let redActiveBlindOk = false;
  let greenActiveBlindOk = false;
  try {
    const btTmp = path.join(tmpDir, 'overnight-lab', 'blind-tests');
    fs.mkdirSync(btTmp, { recursive: true });
    fs.writeFileSync(path.join(btTmp, 'agri-supply-trace.blueprint.json'), '{"id":"agri-supply-trace"}');
    const redActive = checkActiveBlindTestsAgainstRetired(tmpDir, probeSlugs);
    redActiveBlindOk = redActive.length === 1;
    fs.unlinkSync(path.join(btTmp, 'agri-supply-trace.blueprint.json'));
    fs.writeFileSync(path.join(btTmp, 'fresh-service.blueprint.json'), '{"id":"fresh-service"}');
    const greenActive = checkActiveBlindTestsAgainstRetired(tmpDir, probeSlugs);
    greenActiveBlindOk = greenActive.length === 0;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  const liveResult = runRetiredSlugGuard(ROOT);
  const ok = redRetiredOk && greenRetiredOk && redCiProbe.ok === false && greenCiProbe.ok === true && redActiveBlindOk && greenActiveBlindOk && liveResult.ok;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} verify-retired-slug-guard self-test (redSlug=${redRetiredOk} greenSlug=${greenRetiredOk} redCi=${!redCiProbe.ok} greenCi=${greenCiProbe.ok} redActiveBlind=${redActiveBlindOk} greenActiveBlind=${greenActiveBlindOk} live=${liveResult.ok})`
  );
  if (!liveResult.ok) {
    for (const err of liveResult.errors) {
      console.error(`  ${err}`);
    }
  }
  process.exit(ok ? 0 : 1);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
  }
  const result = runRetiredSlugGuard(ROOT);
  if (!result.ok) {
    for (const err of result.errors) {
      console.error(`FAIL ${err}`);
    }
    process.exit(1);
  }
  console.log(`PASS verify-retired-slug-guard (${result.scannedCount} files checked against ${result.retiredCount} retired slugs; pr-ci-gate.yml uses dynamic probe resolution)`);
}
