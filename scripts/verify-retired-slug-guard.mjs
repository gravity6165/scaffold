import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SELF_BASENAME = path.basename(__filename);

export const WORKSPACE_INSTANCE_ROOTS = [
  'out',
  'dist-instances',
  path.join('overnight-lab', 'instances'),
  path.join('overnight-lab', 'out')
];

const PROTECTED_DIR_NAMES = new Set([
  '.git',
  'apps',
  'scripts',
  'blueprints',
  'contracts',
  'docs',
  'specs',
  'design-knowledge',
  'visual-dna',
  'overnight-lab',
  'node_modules'
]);

function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toPosix(relPath) {
  return String(relPath || '').split(path.sep).join('/');
}

function normalizeStringList(raw) {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map((item) => String(item || '').trim())
        .filter((item) => item.length > 0)
    )
  );
}

export function loadRetiredSlugs(rootDir = ROOT) {
  const usedPath = path.join(rootDir, 'contracts', 'retired-domains.json');
  if (!fs.existsSync(usedPath)) {
    return [];
  }
  const parsed = JSON.parse(fs.readFileSync(usedPath, 'utf8'));
  const domains = Array.isArray(parsed?.domains) ? parsed.domains : [];
  return domains
    .map((entry) => String(entry?.slug || '').trim())
    .filter((slug) => slug.length > 0);
}

export function loadRetiredFingerprints(rootDir = ROOT) {
  const usedPath = path.join(rootDir, 'contracts', 'retired-domains.json');
  if (!fs.existsSync(usedPath)) {
    return [];
  }
  const parsed = JSON.parse(fs.readFileSync(usedPath, 'utf8'));
  const combined = [];
  const seen = new Set();
  const pushList = (list, isRetiredSlug) => {
    for (const entry of Array.isArray(list) ? list : []) {
      const slug = String(entry?.slug || '').trim();
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      combined.push({
        slug,
        name: String(entry?.name || '').trim(),
        industry: String(entry?.industry || '').trim(),
        isRetiredSlug,
        exclusiveEntityIds: normalizeStringList(entry?.exclusiveEntityIds),
        exclusiveTerms: normalizeStringList(entry?.exclusiveTerms)
      });
    }
  };
  pushList(parsed?.domains, true);
  pushList(parsed?.historicalFingerprints, false);
  return combined;
}

export function readInstanceBlueprintId(dirPath) {
  const lockPath = path.join(dirPath, 'zone0-lock.json');
  if (fs.existsSync(lockPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
      if (typeof parsed?.blueprintId === 'string' && parsed.blueprintId.trim()) {
        return parsed.blueprintId.trim();
      }
    } catch {
    }
  }
  for (const rel of [
    path.join('apps', 'pc-admin', 'src', 'generated', 'manifest.gen.json'),
    path.join('apps', 'h5-mobile', 'src', 'generated', 'manifest.gen.json')
  ]) {
    const manifestPath = path.join(dirPath, rel);
    if (fs.existsSync(manifestPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        const id = String(parsed?.blueprintId || parsed?.id || parsed?.slug || '').trim();
        if (id) return id;
      } catch {
      }
    }
  }
  return '';
}

export function isGeneratedInstanceDir(dirPath) {
  if (!dirPath || !fs.existsSync(dirPath)) return false;
  try {
    if (!fs.statSync(dirPath).isDirectory()) return false;
  } catch {
    return false;
  }
  return (
    fs.existsSync(path.join(dirPath, 'zone0-lock.json')) ||
    fs.existsSync(path.join(dirPath, 'apps', 'pc-admin', 'src', 'generated', 'manifest.gen.json')) ||
    fs.existsSync(path.join(dirPath, 'apps', 'h5-mobile', 'src', 'generated', 'manifest.gen.json'))
  );
}

export function detectStaleInstanceDirs(rootDir = ROOT, options = {}) {
  const currentSlug = String(options.currentSlug || '').trim().toLowerCase();
  const retiredSet = new Set(
    (Array.isArray(options.retiredSlugs) ? options.retiredSlugs : loadRetiredSlugs(rootDir))
      .map((s) => String(s || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const excludePaths = new Set(
    (Array.isArray(options.excludePaths) ? options.excludePaths : [])
      .map((p) => path.resolve(p))
  );
  const scanRoots = [
    ...WORKSPACE_INSTANCE_ROOTS.map((rel) => path.join(rootDir, rel)),
    ...(Array.isArray(options.extraRoots) ? options.extraRoots.map((p) => path.resolve(p)) : [])
  ];
  const seenDirs = new Set();
  const staleDirs = [];

  for (const scanRoot of scanRoots) {
    const absRoot = path.resolve(scanRoot);
    if (!fs.existsSync(absRoot)) continue;
    let stat;
    try {
      stat = fs.statSync(absRoot);
    } catch {
      continue;
    }
    if (!stat.isDirectory()) continue;

    if (isGeneratedInstanceDir(absRoot) && !excludePaths.has(absRoot)) {
      const bpId = readInstanceBlueprintId(absRoot);
      if (!currentSlug || bpId.toLowerCase() !== currentSlug) {
        if (!seenDirs.has(absRoot)) {
          seenDirs.add(absRoot);
          staleDirs.push({
            dir: absRoot,
            blueprintId: bpId || path.basename(absRoot),
            reason: 'generated_instance_residue'
          });
        }
      }
      continue;
    }

    for (const entry of fs.readdirSync(absRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const childAbs = path.resolve(absRoot, entry.name);
      if (excludePaths.has(childAbs) || seenDirs.has(childAbs)) continue;
      const childNameLower = entry.name.toLowerCase();
      if (childNameLower === 'baseline') continue;
      const isInst = isGeneratedInstanceDir(childAbs);
      const isRetiredDir = retiredSet.has(childNameLower);
      if (!isInst && !isRetiredDir) continue;
      const bpId = isInst ? readInstanceBlueprintId(childAbs) : entry.name;
      if (currentSlug && bpId.toLowerCase() === currentSlug && !isRetiredDir) continue;
      seenDirs.add(childAbs);
      staleDirs.push({
        dir: childAbs,
        blueprintId: bpId || entry.name,
        reason: isRetiredDir ? 'retired_slug_instance_dir' : 'generated_instance_residue'
      });
    }
  }

  return {
    ok: staleDirs.length === 0,
    staleDirs
  };
}

export function purgeStaleInstanceDirs(staleDirs, rootDir = ROOT) {
  const absRepoRoot = path.resolve(rootDir);
  const purged = [];
  for (const item of Array.isArray(staleDirs) ? staleDirs : []) {
    const target = path.resolve(typeof item === 'string' ? item : String(item?.dir || ''));
    if (!target || target === absRepoRoot || target === path.dirname(absRepoRoot)) {
      throw new Error(`Refusing to purge protected root path: ${target}`);
    }
    const baseName = path.basename(target);
    if (PROTECTED_DIR_NAMES.has(baseName)) {
      throw new Error(`Refusing to purge protected directory: ${target}`);
    }
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true });
      purged.push(target);
    }
  }
  return purged;
}

export function scanTextForContamination(content, relFilePath, fingerprints, currentSlug = '') {
  const hits = [];
  const currentLower = String(currentSlug || '').trim().toLowerCase();
  const lines = String(content || '').split(/\r?\n/);

  const compiled = (Array.isArray(fingerprints) ? fingerprints : [])
    .filter((fp) => fp && fp.slug && fp.slug.toLowerCase() !== currentLower)
    .map((fp) => ({
      slug: fp.slug,
      isRetiredSlug: Boolean(fp.isRetiredSlug),
      slugRe: fp.isRetiredSlug
        ? new RegExp(
            `(?:["'\`\\/]${escapeRegex(fp.slug)}\\.blueprint\\.json|blueprintId["'\\s:=]+["'\`]${escapeRegex(fp.slug)}["'\`])`,
            'i'
          )
        : null,
      entityMatchers: (fp.exclusiveEntityIds || []).map((id) => ({
        token: id,
        re: new RegExp(`(?<![a-z0-9_])${escapeRegex(id)}(?![a-z0-9_])`, 'i')
      })),
      terms: fp.exclusiveTerms || []
    }));

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;
    for (const entry of compiled) {
      if (entry.slugRe && entry.slugRe.test(line)) {
        hits.push({
          file: relFilePath,
          line: i + 1,
          sourceSlug: entry.slug,
          kind: 'retired_slug',
          token: entry.slug,
          snippet: line.trim().slice(0, 140)
        });
      }
      for (const matcher of entry.entityMatchers) {
        if (matcher.re.test(line)) {
          hits.push({
            file: relFilePath,
            line: i + 1,
            sourceSlug: entry.slug,
            kind: 'entity_id',
            token: matcher.token,
            snippet: line.trim().slice(0, 140)
          });
        }
      }
      for (const term of entry.terms) {
        if (line.includes(term)) {
          hits.push({
            file: relFilePath,
            line: i + 1,
            sourceSlug: entry.slug,
            kind: 'dictionary_term',
            token: term,
            snippet: line.trim().slice(0, 140)
          });
        }
      }
    }
  }
  return hits;
}

function collectInstanceFilesToScan(instanceDir) {
  const files = [];
  const walkDir = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'dist') continue;
        walkDir(full);
      } else if (entry.isFile() && /\.(?:ts|tsx|js|mjs|json)$/i.test(entry.name)) {
        files.push(full);
      }
    }
  };

  walkDir(path.join(instanceDir, 'apps', 'pc-admin', 'src', 'generated'));
  walkDir(path.join(instanceDir, 'apps', 'h5-mobile', 'src', 'generated'));
  walkDir(path.join(instanceDir, 'blueprints'));

  for (const rel of [
    path.join('apps', 'pc-admin', 'src', 'components', 'runtime', 'blueprintBundle.ts'),
    path.join('apps', 'h5-mobile', 'src', 'views', 'runtime', 'blueprintBundle.ts')
  ]) {
    const abs = path.join(instanceDir, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      files.push(abs);
    }
  }

  return Array.from(new Set(files)).sort();
}

export function scanInstanceForContamination(instanceDir, options = {}) {
  const rootDir = options.rootDir || ROOT;
  const fingerprints = Array.isArray(options.fingerprints)
    ? options.fingerprints
    : loadRetiredFingerprints(rootDir);
  const currentSlug = String(options.currentSlug || readInstanceBlueprintId(instanceDir) || '').trim();
  const files = collectInstanceFilesToScan(instanceDir);
  const hits = [];

  for (const absPath of files) {
    const rel = toPosix(path.relative(instanceDir, absPath));
    const content = fs.readFileSync(absPath, 'utf8');
    hits.push(...scanTextForContamination(content, rel, fingerprints, currentSlug));
  }

  return {
    ok: hits.length === 0,
    currentSlug,
    scannedFiles: files.length,
    hits
  };
}

export function scanContentForRetiredBlueprintPaths(content, retiredSlugs) {
  const hits = [];
  const lines = String(content || '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const slug of retiredSlugs) {
      const escaped = escapeRegex(slug);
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
  const globRe = new RegExp('tests/fixtures/blueprints/' + '\\*' + '\\.blueprint\\.json');
  const hardcodedRe = new RegExp('--blueprint\\s+["\x27]?(?:blueprints|overnight-lab/blind-tests|tests/fixtures/blueprints)/[a-z0-9-]+\\.blueprint\\.json["\x27]?', 'i');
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

export function checkScaffoldBlueprintWhitelist(rootDir) {
  const errors = [];
  const skipDirs = new Set(['.git', 'node_modules', '.next', 'out', 'dist']);
  const allowedPrefix = 'tests/fixtures/blueprints/';
  if (fs.existsSync(path.join(rootDir, 'overnight-lab'))) {
    errors.push('FORBIDDEN_OVERNIGHT_LAB: overnight-lab/ must not exist inside demo-factory-scaffold');
  }
  const walk = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (skipDirs.has(entry.name)) continue;
        walk(path.join(dir, entry.name));
      } else if (entry.isFile() && entry.name.endsWith('.blueprint.json')) {
        const rel = toPosix(path.relative(rootDir, path.join(dir, entry.name)));
        if (!rel.startsWith(allowedPrefix) || rel.slice(allowedPrefix.length).includes('/')) {
          errors.push(`BLUEPRINT_OUTSIDE_WHITELIST: "${rel}" is forbidden inside scaffold; only tests/fixtures/blueprints/*.blueprint.json is allowed`);
        }
      }
    }
  };
  walk(rootDir);
  return errors;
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
  const btDir = path.join(rootDir, 'tests', 'fixtures', 'blueprints');
  if (!fs.existsSync(btDir) || retiredSet.size === 0) {
    return [];
  }
  const errors = [];
  for (const entry of fs.readdirSync(btDir).sort()) {
    if (!entry.endsWith('.blueprint.json')) continue;
    const fileSlug = entry.replace(/\.blueprint\.json$/i, '').toLowerCase();
    if (retiredSet.has(fileSlug)) {
      errors.push(
        `tests/fixtures/blueprints/${entry} uses retired slug "${fileSlug}" from contracts/retired-domains.json — keep fixtures domain-neutral`
      );
      continue;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(btDir, entry), 'utf8'));
      const bpId = String(parsed?.id || '').trim().toLowerCase();
      if (bpId && retiredSet.has(bpId)) {
        errors.push(
          `tests/fixtures/blueprints/${entry} declares retired id "${bpId}" from contracts/retired-domains.json — keep fixtures domain-neutral`
        );
      }
    } catch {
    }
  }
  return errors;
}

export function checkActiveBlindTestsForContamination(rootDir, fingerprints) {
  const btDir = path.join(rootDir, 'tests', 'fixtures', 'blueprints');
  if (!fs.existsSync(btDir)) return [];
  const errors = [];
  for (const entry of fs.readdirSync(btDir).sort()) {
    if (!entry.endsWith('.blueprint.json')) continue;
    const absPath = path.join(btDir, entry);
    const rel = `tests/fixtures/blueprints/${entry}`;
    const content = fs.readFileSync(absPath, 'utf8');
    let currentSlug = entry.replace(/\.blueprint\.json$/i, '');
    try {
      const parsed = JSON.parse(content);
      if (parsed?.id) currentSlug = String(parsed.id).trim();
    } catch {
    }
    const hits = scanTextForContamination(content, rel, fingerprints, currentSlug);
    for (const hit of hits) {
      errors.push(
        `${hit.file}:${hit.line} cross-industry contamination [${hit.kind}] "${hit.token}" (from historical domain "${hit.sourceSlug}")`
      );
    }
  }
  return errors;
}

export function runRetiredSlugGuard(rootDir = ROOT) {
  const retiredSlugs = loadRetiredSlugs(rootDir);
  if (retiredSlugs.length === 0) {
    return { ok: false, errors: ['No retired slugs loaded from contracts/retired-domains.json'], scannedCount: 0, retiredCount: 0 };
  }
  const fingerprints = loadRetiredFingerprints(rootDir);
  const files = collectTargetFiles(rootDir);
  const errors = [];
  for (const filePath of files) {
    const rel = toPosix(path.relative(rootDir, filePath));
    const content = fs.readFileSync(filePath, 'utf8');
    const hits = scanContentForRetiredBlueprintPaths(content, retiredSlugs);
    for (const hit of hits) {
      errors.push(`${rel}:${hit.line} hardcodes retired blueprint "${hit.slug}.blueprint.json"`);
    }
  }
  errors.push(...checkScaffoldBlueprintWhitelist(rootDir));
  errors.push(...checkActiveBlindTestsAgainstRetired(rootDir, retiredSlugs));
  errors.push(...checkActiveBlindTestsForContamination(rootDir, fingerprints));

  const staleCheck = detectStaleInstanceDirs(rootDir, { retiredSlugs });
  for (const stale of staleCheck.staleDirs) {
    errors.push(
      `stale generated instance directory found on disk: ${toPosix(path.relative(rootDir, stale.dir))} (blueprintId="${stale.blueprintId}", reason=${stale.reason}) — delete it or run with --purge-stale`
    );
  }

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
    retiredCount: retiredSlugs.length,
    fingerprintCount: fingerprints.length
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
    'BLUEPRINTS=(tests/fixtures/blueprints/*.blueprint.json)\nPROBE_BP="${BLUEPRINTS[0]}"\nnode scripts/instantiate-demo.mjs --blueprint "$PROBE_BP" --out /tmp/probe'
  );

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'retired-slug-st-'));
  let redActiveBlindOk = false;
  let greenActiveBlindOk = false;
  let redWhitelistOk = false;
  let greenWhitelistOk = false;
  let redStaleDirOk = false;
  let greenStalePurgedOk = false;
  let redContamIdOk = false;
  let redContamTermOk = false;
  let greenContamCleanOk = false;

  try {
    const btTmp = path.join(tmpDir, 'tests', 'fixtures', 'blueprints');
    fs.mkdirSync(btTmp, { recursive: true });
    fs.writeFileSync(path.join(btTmp, 'agri-supply-trace.blueprint.json'), '{"id":"agri-supply-trace"}');
    const redActive = checkActiveBlindTestsAgainstRetired(tmpDir, probeSlugs);
    redActiveBlindOk = redActive.length === 1;
    fs.unlinkSync(path.join(btTmp, 'agri-supply-trace.blueprint.json'));
    fs.writeFileSync(path.join(btTmp, 'fresh-service.blueprint.json'), '{"id":"fresh-service"}');
    const greenActive = checkActiveBlindTestsAgainstRetired(tmpDir, probeSlugs);
    greenActiveBlindOk = greenActive.length === 0;
    const leakDir = path.join(tmpDir, 'blueprints');
    fs.mkdirSync(leakDir, { recursive: true });
    fs.writeFileSync(path.join(leakDir, 'leaked.blueprint.json'), '{"id":"leaked"}');
    redWhitelistOk = checkScaffoldBlueprintWhitelist(tmpDir).some((e) => e.includes('BLUEPRINT_OUTSIDE_WHITELIST'));
    fs.rmSync(leakDir, { recursive: true, force: true });
    greenWhitelistOk = checkScaffoldBlueprintWhitelist(tmpDir).length === 0;

    const staleInstDir = path.join(tmpDir, 'out', 'old-aviation-demo');
    fs.mkdirSync(staleInstDir, { recursive: true });
    fs.writeFileSync(path.join(staleInstDir, 'zone0-lock.json'), JSON.stringify({ blueprintId: 'aviation-mro-fleet' }));
    const staleRed = detectStaleInstanceDirs(tmpDir, { retiredSlugs: probeSlugs });
    redStaleDirOk = !staleRed.ok && staleRed.staleDirs.length === 1;
    purgeStaleInstanceDirs(staleRed.staleDirs, tmpDir);
    const staleGreen = detectStaleInstanceDirs(tmpDir, { retiredSlugs: probeSlugs });
    greenStalePurgedOk = staleGreen.ok && !fs.existsSync(staleInstDir);

    const instDir = path.join(tmpDir, 'sample-inst');
    const genDir = path.join(instDir, 'apps', 'pc-admin', 'src', 'generated');
    fs.mkdirSync(genDir, { recursive: true });
    fs.writeFileSync(
      path.join(genDir, 'mockSeed.gen.ts'),
      'export const INITIAL_SEED = { mro_defect_ticket: [{ part: "CFM56高压涡轮叶片" }] };\n',
      'utf8'
    );
    const realFingerprints = loadRetiredFingerprints(ROOT);
    const contamRed = scanInstanceForContamination(instDir, {
      currentSlug: 'fresh-service',
      rootDir: ROOT,
      fingerprints: realFingerprints
    });
    redContamIdOk = contamRed.hits.some((h) => h.kind === 'entity_id' && h.token === 'mro_defect_ticket');
    redContamTermOk = contamRed.hits.some((h) => h.kind === 'dictionary_term' && h.token === 'CFM56高压涡轮叶片');

    fs.writeFileSync(
      path.join(genDir, 'mockSeed.gen.ts'),
      'export const INITIAL_SEED = { fresh_service_order: [{ item: "常规门店维保套餐" }] };\n',
      'utf8'
    );
    const contamGreen = scanInstanceForContamination(instDir, {
      currentSlug: 'fresh-service',
      rootDir: ROOT,
      fingerprints: realFingerprints
    });
    greenContamCleanOk = contamGreen.ok && contamGreen.hits.length === 0;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const liveResult = runRetiredSlugGuard(ROOT);
  const ok =
    redRetiredOk &&
    greenRetiredOk &&
    redCiProbe.ok === false &&
    greenCiProbe.ok === true &&
    redActiveBlindOk &&
    greenActiveBlindOk &&
    redWhitelistOk &&
    greenWhitelistOk &&
    redStaleDirOk &&
    greenStalePurgedOk &&
    redContamIdOk &&
    redContamTermOk &&
    greenContamCleanOk &&
    liveResult.ok;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} verify-retired-slug-guard self-test (redSlug=${redRetiredOk} greenSlug=${greenRetiredOk} redCi=${!redCiProbe.ok} greenCi=${greenCiProbe.ok} redActiveBlind=${redActiveBlindOk} greenActiveBlind=${greenActiveBlindOk} redWhitelist=${redWhitelistOk} greenWhitelist=${greenWhitelistOk} redStaleDir=${redStaleDirOk} greenStalePurged=${greenStalePurgedOk} redContamId=${redContamIdOk} redContamTerm=${redContamTermOk} greenContamClean=${greenContamCleanOk} live=${liveResult.ok})`
  );
  if (!liveResult.ok) {
    for (const err of liveResult.errors) {
      console.error(`  ${err}`);
    }
  }
  process.exit(ok ? 0 : 1);
}

function parseCliFlag(argv, flag) {
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === flag && argv[i + 1]) return argv[i + 1];
    if (argv[i].startsWith(`${flag}=`)) return argv[i].slice(flag.length + 1);
  }
  return '';
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) {
    runSelfTest();
  }
  if (argv.includes('--purge-stale')) {
    const stale = detectStaleInstanceDirs(ROOT);
    const purged = purgeStaleInstanceDirs(stale.staleDirs, ROOT);
    console.log(`PASS verify-retired-slug-guard --purge-stale (purged=${purged.length})`);
    for (const p of purged) {
      console.log(`  PURGED ${toPosix(path.relative(ROOT, p))}`);
    }
    process.exit(0);
  }
  const instanceArg = parseCliFlag(argv, '--instance');
  if (instanceArg) {
    const instAbs = path.isAbsolute(instanceArg) ? instanceArg : path.resolve(process.cwd(), instanceArg);
    const slugArg = parseCliFlag(argv, '--slug');
    const report = scanInstanceForContamination(instAbs, { currentSlug: slugArg, rootDir: ROOT });
    if (!report.ok) {
      for (const hit of report.hits) {
        console.error(
          `FAIL ${hit.file}:${hit.line} [${hit.kind}] "${hit.token}" (from historical domain "${hit.sourceSlug}") -> ${hit.snippet}`
        );
      }
      process.exit(1);
    }
    console.log(
      `PASS verify-retired-slug-guard --instance (${report.scannedFiles} generated files clean for slug="${report.currentSlug || 'unknown'}")`
    );
    process.exit(0);
  }
  const result = runRetiredSlugGuard(ROOT);
  if (!result.ok) {
    for (const err of result.errors) {
      console.error(`FAIL ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `PASS verify-retired-slug-guard (${result.scannedCount} files checked against ${result.retiredCount} retired slugs & ${result.fingerprintCount} historical domain fingerprints; workspace clean; pr-ci-gate.yml uses dynamic probe resolution)`
  );
}
