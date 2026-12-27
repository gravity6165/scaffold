import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_RULES_PATH = path.join(__dirname, 'critic-rules.json');

export function loadCriticRules(rulesPath = DEFAULT_RULES_PATH) {
  const raw = fs.readFileSync(rulesPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed.rules) || parsed.rules.length === 0) {
    throw new Error('critic-rules.json must define a non-empty rules array');
  }
  return parsed;
}

function stripStrings(source) {
  let out = '';
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += ' ';
      i++;
      while (i < source.length) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i++;
          break;
        }
        out += source[i] === '\n' ? '\n' : ' ';
        i++;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function scanCodeComments(source) {
  const sanitized = stripStrings(source);
  const issues = [];
  const lineToken = String.fromCharCode(47, 47);
  const blockStart = String.fromCharCode(47, 42);
  const blockEnd = String.fromCharCode(42, 47);
  const lines = sanitized.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes(lineToken) || line.includes(blockStart) || line.includes(blockEnd)) {
      issues.push({ line: idx + 1, snippet: line.trim() });
    }
  });
  return issues;
}

function hasEmptyMetaBullet(text) {
  const trimmed = String(text || '').trim();
  return /•\s*(?:-|—|$)/.test(trimmed);
}

function findSlopToken(source, tokens) {
  const text = String(source || '');
  for (const token of tokens) {
    if (text.includes(token)) {
      return token;
    }
  }
  return null;
}

function evaluateRule(rule, fixture) {
  const bp = fixture.blueprint || {};
  const surfaces = Array.isArray(fixture.surfaces) ? fixture.surfaces : [];
  const reasons = [];

  if (rule.id === 'missing-primary-cta') {
    if (surfaces.length === 0) {
      reasons.push('no surfaces present in fixture');
    }
    for (const s of surfaces) {
      const cta = s.primaryCta;
      if (!cta || cta.enabled !== true || String(cta.label || '').trim().length === 0) {
        reasons.push(`surface ${s.id || s.route || 'unknown'} missing enabled primary CTA`);
      }
    }
  } else if (rule.id === 'thin-master-entity') {
    const minFields = rule.binaryPredicate?.minFields ?? 5;
    const entities = Array.isArray(bp.entities) ? bp.entities : [];
    for (const entity of entities) {
      if (entity.kind !== 'master') {
        continue;
      }
      const fields = Array.isArray(entity.fields) ? entity.fields : [];
      if (fields.length < minFields) {
        reasons.push(`master entity ${entity.id} has ${fields.length} fields (< ${minFields})`);
      }
      if (!entity.keyField || !entity.labelField) {
        reasons.push(`master entity ${entity.id} missing keyField or labelField`);
      }
    }
  } else if (rule.id === 'unbound-mobile-route') {
    const registered = new Set(Array.isArray(bp.mobileRoutes) ? bp.mobileRoutes : []);
    const tiles = Array.isArray(bp.mobileTiles) ? bp.mobileTiles : [];
    for (const tile of tiles) {
      if (!tile.targetRoute || !registered.has(tile.targetRoute)) {
        reasons.push(`mobile tile ${tile.id || 'unknown'} references unbound route ${tile.targetRoute || 'empty'}`);
      }
    }
  } else if (rule.id === 'overflow-fixed-width') {
    for (const s of surfaces) {
      const layout = s.layout || {};
      const vp = Number(layout.viewportWidthPx || 0);
      const fixed = Number(layout.fixedWidthPx || 0);
      const scroll = Number(layout.scrollWidthPx || 0);
      if (vp <= 0) {
        reasons.push(`surface ${s.id || s.route || 'unknown'} missing viewportWidthPx`);
        continue;
      }
      if (fixed > vp) {
        reasons.push(`surface ${s.id || s.route || 'unknown'} fixedWidthPx ${fixed} > viewportWidthPx ${vp}`);
      }
      if (scroll > vp + 1) {
        reasons.push(`surface ${s.id || s.route || 'unknown'} scrollWidthPx ${scroll} > viewportWidthPx ${vp}`);
      }
    }
  } else if (rule.id === 'comment-slop-leak') {
    const slopTokens = rule.binaryPredicate?.slopTokens || ['TODO:', 'FIXME:', 'TBD', 'Lorem ipsum'];
    for (const s of surfaces) {
      const code = String(s.sourceCode || '');
      const commentHits = scanCodeComments(code);
      if (commentHits.length > 0) {
        reasons.push(`surface ${s.id || s.route || 'unknown'} contains forbidden comment at line ${commentHits[0].line}`);
      }
      const slopHit = findSlopToken(code, slopTokens);
      if (slopHit) {
        reasons.push(`surface ${s.id || s.route || 'unknown'} contains slop token ${slopHit}`);
      }
    }
  } else if (rule.id === 'missing-required-asterisk') {
    for (const s of surfaces) {
      const fields = Array.isArray(s.formFields) ? s.formFields : [];
      for (const field of fields) {
        if (field.required && !String(field.label || '').includes('*')) {
          reasons.push(`surface ${s.id || s.route || 'unknown'} required field ${field.name || field.label} missing '*'`);
        }
      }
    }
  } else if (rule.id === 'empty-meta-bullet') {
    for (const s of surfaces) {
      const rows = Array.isArray(s.metaRows) ? s.metaRows : [];
      for (const row of rows) {
        if (hasEmptyMetaBullet(row)) {
          reasons.push(`surface ${s.id || s.route || 'unknown'} meta row has empty bullet: "${row}"`);
        }
      }
    }
  } else if (rule.id === 'rbac-fail-open') {
    const actions = Array.isArray(bp.actions) ? bp.actions : [];
    for (const action of actions) {
      if (action.isPublic === true) {
        continue;
      }
      if (!Array.isArray(action.allowedRoles) || action.allowedRoles.length === 0) {
        reasons.push(`action ${action.id || 'unknown'} omits explicit allowedRoles`);
      }
    }
  } else {
    reasons.push(`unimplemented rule predicate for ${rule.id}`);
  }

  return {
    ruleId: rule.id,
    severity: rule.severity,
    tier: rule.tier,
    status: reasons.length === 0 ? 'PASS' : 'FAIL',
    reasons
  };
}

export function evaluateCriticFixture(fixture, rulesDoc) {
  const results = rulesDoc.rules.map((rule) => evaluateRule(rule, fixture));
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const passed = results.length - failed;
  return {
    status: failed === 0 ? 'PASS' : 'FAIL',
    totalRules: results.length,
    passed,
    failed,
    results
  };
}

export function createBaselineFixture() {
  return {
    fixtureId: 'clean-baseline-v1',
    blueprint: {
      industry: 'warehouse-ops',
      entities: [
        {
          id: 'inventory-item',
          kind: 'master',
          keyField: 'skuCode',
          labelField: 'itemName',
          fields: [
            { name: 'skuCode', type: 'string', required: true },
            { name: 'itemName', type: 'string', required: true },
            { name: 'category', type: 'enum', required: true },
            { name: 'warehouseId', type: 'relation', required: true },
            { name: 'unit', type: 'string', required: true },
            { name: 'status', type: 'enum', required: true }
          ]
        }
      ],
      mobileRoutes: ['/m/home', '/m/inventory/list', '/m/inventory/receive'],
      mobileTiles: [
        { id: 'tile-list', label: '库存查询', targetRoute: '/m/inventory/list' },
        { id: 'tile-receive', label: '入库登记', targetRoute: '/m/inventory/receive' }
      ],
      actions: [
        { id: 'inventory.create', isPublic: false, allowedRoles: ['admin', 'warehouse_manager'] },
        { id: 'inventory.view', isPublic: false, allowedRoles: ['admin', 'warehouse_manager', 'operator'] }
      ]
    },
    surfaces: [
      {
        id: 'pc-inventory-list',
        surface: 'pc',
        route: '/inventory',
        primaryCta: { label: '新增物料', enabled: true },
        layout: { viewportWidthPx: 1440, fixedWidthPx: 1200, scrollWidthPx: 1440 },
        formFields: [
          { name: 'skuCode', label: '物料编码 *', required: true },
          { name: 'remark', label: '备注', required: false }
        ],
        metaRows: ['主数据 • 已启用', '负责人 • 张工'],
        sourceCode: 'export function InventoryHeader() { return "新增物料"; }'
      },
      {
        id: 'h5-inventory-receive',
        surface: 'h5',
        route: '/m/inventory/receive',
        primaryCta: { label: '确认入库', enabled: true },
        layout: { viewportWidthPx: 390, fixedWidthPx: 358, scrollWidthPx: 390 },
        formFields: [
          { name: 'qty', label: '入库数量 *', required: true }
        ],
        metaRows: ['仓库 • 一号仓'],
        sourceCode: 'export const receiveLabel = "确认入库";'
      }
    ]
  };
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function buildDefectInjections() {
  return [
    {
      id: 'inject-missing-primary-cta',
      expectedRule: 'missing-primary-cta',
      mutate(fx) {
        fx.surfaces[0].primaryCta = null;
      }
    },
    {
      id: 'inject-thin-master-entity',
      expectedRule: 'thin-master-entity',
      mutate(fx) {
        fx.blueprint.entities[0].fields = fx.blueprint.entities[0].fields.slice(0, 3);
      }
    },
    {
      id: 'inject-unbound-mobile-route',
      expectedRule: 'unbound-mobile-route',
      mutate(fx) {
        fx.blueprint.mobileTiles.push({
          id: 'tile-orphan',
          label: '异常复核',
          targetRoute: '/m/inventory/nonexistent'
        });
      }
    },
    {
      id: 'inject-overflow-fixed-width',
      expectedRule: 'overflow-fixed-width',
      mutate(fx) {
        fx.surfaces[1].layout.fixedWidthPx = 480;
        fx.surfaces[1].layout.scrollWidthPx = 480;
      }
    },
    {
      id: 'inject-comment-slop-leak',
      expectedRule: 'comment-slop-leak',
      mutate(fx) {
        const slash = String.fromCharCode(47, 47);
        fx.surfaces[0].sourceCode = `export const title = "库存"; ${slash} forbidden leak\nconst note = "TODO: wire API";`;
      }
    },
    {
      id: 'inject-missing-required-asterisk',
      expectedRule: 'missing-required-asterisk',
      mutate(fx) {
        fx.surfaces[0].formFields[0].label = '物料编码';
      }
    },
    {
      id: 'inject-empty-meta-bullet',
      expectedRule: 'empty-meta-bullet',
      mutate(fx) {
        fx.surfaces[0].metaRows.push('批次 • -');
      }
    },
    {
      id: 'inject-rbac-fail-open',
      expectedRule: 'rbac-fail-open',
      mutate(fx) {
        fx.blueprint.actions.push({
          id: 'inventory.delete',
          isPublic: false,
          allowedRoles: []
        });
      }
    }
  ];
}

export function runCalibrationSelfTest(rulesDoc) {
  const baseline = createBaselineFixture();
  const baselineEval = evaluateCriticFixture(baseline, rulesDoc);
  const injections = buildDefectInjections();

  const injectionResults = injections.map((inj) => {
    const mutated = clone(baseline);
    inj.mutate(mutated);
    const report = evaluateCriticFixture(mutated, rulesDoc);
    const expectedHit = report.results.find((r) => r.ruleId === inj.expectedRule && r.status === 'FAIL');
    const caught = report.status === 'FAIL' && Boolean(expectedHit);
    return {
      injectionId: inj.id,
      expectedRule: inj.expectedRule,
      observedStatus: report.status,
      caught,
      triggeredRules: report.results.filter((r) => r.status === 'FAIL').map((r) => r.ruleId),
      reasons: expectedHit ? expectedHit.reasons : []
    };
  });

  const caughtCount = injectionResults.filter((r) => r.caught).length;
  const tp = caughtCount;
  const fn = injections.length - caughtCount;
  const tn = baselineEval.status === 'PASS' ? 1 : 0;
  const fp = baselineEval.status === 'PASS' ? 0 : 1;

  const tprPct = Number(((tp / injections.length) * 100).toFixed(1));
  const tnrPct = Number(((tn / (tn + fp)) * 100).toFixed(1));
  const fprPct = Number(((fp / (tn + fp)) * 100).toFixed(1));
  const minSample = rulesDoc.calibrationThresholds?.minSampleForAdequatePower ?? 20;
  const totalSamples = 1 + injections.length;
  const powerStatus = totalSamples >= minSample ? 'ADEQUATE' : (rulesDoc.calibrationThresholds?.lowPowerFlag ?? 'LOW_POWER');

  const ok = baselineEval.status === 'PASS' && fn === 0;
  return {
    status: ok ? 'PASS' : 'FAIL',
    baseline: {
      fixtureId: baseline.fixtureId,
      status: baselineEval.status,
      passed: baselineEval.passed,
      failed: baselineEval.failed,
      totalRules: baselineEval.totalRules
    },
    metrics: {
      tp,
      fn,
      tn,
      fp,
      tprPct,
      tnrPct,
      fprPct,
      totalSamples,
      lowPowerPos: injections.length < minSample,
      lowPowerNeg: 1 < minSample,
      powerStatus
    },
    injections: injectionResults
  };
}

function main() {
  const args = process.argv.slice(2);
  const jsonMode = args.includes('--json');
  const fixtureIdx = args.indexOf('--fixture');
  const rulesIdx = args.indexOf('--rules');
  const rulesPath = rulesIdx >= 0 ? path.resolve(args[rulesIdx + 1]) : DEFAULT_RULES_PATH;
  const rulesDoc = loadCriticRules(rulesPath);

  if (fixtureIdx >= 0) {
    const fixturePath = path.resolve(args[fixtureIdx + 1]);
    const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
    const report = evaluateCriticFixture(fixture, rulesDoc);
    if (jsonMode) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`${report.status} fixture=${fixture.fixtureId || fixturePath} (${report.passed}/${report.totalRules} rules passed)`);
      for (const r of report.results) {
        const detail = r.reasons.length > 0 ? ` — ${r.reasons.join('; ')}` : '';
        console.log(`  [${r.status}] ${r.ruleId} (${r.severity})${detail}`);
      }
    }
    process.exit(report.status === 'PASS' ? 0 : 1);
  }

  const cal = runCalibrationSelfTest(rulesDoc);
  if (jsonMode) {
    console.log(JSON.stringify(cal, null, 2));
  } else {
    console.log(`BASELINE [${cal.baseline.status}] ${cal.baseline.fixtureId} (${cal.baseline.passed}/${cal.baseline.totalRules} rules passed)`);
    for (const inj of cal.injections) {
      const tag = inj.caught ? 'FAIL-CAUGHT' : 'MISSED';
      console.log(`  [${tag}] ${inj.injectionId} -> expected=${inj.expectedRule} observed=${inj.observedStatus} triggered=${inj.triggeredRules.join(',')}`);
    }
    console.log(`METRICS tprPct=${cal.metrics.tprPct} tnrPct=${cal.metrics.tnrPct} fprPct=${cal.metrics.fprPct} powerStatus=${cal.metrics.powerStatus} (n=${cal.metrics.totalSamples})`);
    console.log(`${cal.status} verify-critic-calibration`);
  }
  process.exit(cal.status === 'PASS' ? 0 : 1);
}

const isEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isEntrypoint) {
  main();
}
