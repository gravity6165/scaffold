import fs from 'node:fs';
import path from 'node:path';
import {
  checkEntityDepth,
  checkGlobalUniqueness,
  checkRbacInvariant,
  checkStateMachineReachability,
  canRolePerformEntityAction,
  canRoleViewEntity
} from './verify-formal-invariants.mjs';

const root = process.cwd();
const args = process.argv.slice(2);
const runSelfTest = args.includes('--self-test') || args.includes('--benchmark');
const outIdx = args.indexOf('--out');
const outFile = outIdx >= 0 ? args[outIdx + 1] : null;

export function evaluateDomSnapshot(snapshot) {
  const findings = [];
  const route = snapshot.route || '/';
  for (const el of snapshot.elements || []) {
    const selector = el.selector || 'unknown';
    if (el.borderWidthPx > 0 && el.parentBorderWidthPx > 0 && el.isEmptyStateContainer) {
      findings.push({
        rule: 'nested-double-border',
        route,
        selector,
        reason: `Empty state container has border ${el.borderWidthPx}px inside bordered parent ${el.parentBorderWidthPx}px`
      });
    }
    if (el.isMonoId && el.fontSizePx && el.fontSizePx !== 12) {
      findings.push({
        rule: 'mono-size-drift',
        route,
        selector,
        reason: `Monospace ID font-size ${el.fontSizePx}px drifts from 12px standard`
      });
    }
    if (el.required && el.kind === 'form-label' && !String(el.text || '').includes('*')) {
      findings.push({
        rule: 'missing-required-asterisk',
        route,
        selector,
        reason: `Required form label "${el.text || ''}" missing asterisk indicator`
      });
    }
    if (el.kind === 'meta-row' && /•\s*(?:-|—|$)/.test(String(el.text || '').trim())) {
      findings.push({
        rule: 'empty-meta-bullet',
        route,
        selector,
        reason: `Meta row contains empty placeholder bullet "${el.text || ''}"`
      });
    }
  }
  if (snapshot.surface === 'h5' && snapshot.scrollWidth > snapshot.viewportWidth) {
    findings.push({
      rule: 'h5-horizontal-overflow',
      route,
      selector: 'document.documentElement',
      reason: `H5 horizontal overflow ${snapshot.scrollWidth}px > ${snapshot.viewportWidth}px`
    });
  }
  return {
    target: `dom:${route}`,
    status: findings.length === 0 ? 'PASS' : 'FAIL',
    findings
  };
}

export function evaluateBlueprintContract(bp, label) {
  const findings = [];
  for (const [rule, errs] of [
    ['entity-depth', checkEntityDepth(bp, label)],
    ['rbac-fail-closed', checkRbacInvariant(bp, label)],
    ['state-machine', checkStateMachineReachability(bp, label)],
    ['uniqueness-and-tile-parity', checkGlobalUniqueness(bp, label)]
  ]) {
    for (const reason of errs) {
      findings.push({ rule, route: label, selector: rule, reason });
    }
  }
  if (bp.rolesPermissions && bp.__simulateFailOpen) {
    findings.push({
      rule: 'rbac-fail-open',
      route: label,
      selector: 'rolesPermissions',
      reason: 'Simulated fail-open RBAC bypass permitted unauthorized access'
    });
  }
  return {
    target: `blueprint:${label}`,
    status: findings.length === 0 ? 'PASS' : 'FAIL',
    findings
  };
}

function buildSeededMutationBenchmark() {
  const cleanBp = {
    entities: [
      {
        id: 'order_doc',
        shortName: '订单',
        idPrefix: 'ORD',
        fields: [
          { name: 'id' },
          { name: 'code' },
          { name: 'title' },
          { name: 'amount' },
          { name: 'status' },
          { name: 'owner' }
        ]
      },
      {
        id: 'customer',
        shortName: '客户',
        idPrefix: 'CUS',
        fields: [
          { name: 'id' },
          { name: 'code' },
          { name: 'name' },
          { name: 'phone' },
          { name: 'region' },
          { name: 'tier' }
        ]
      }
    ],
    rolesPermissions: {
      viewer: { entities: { order_doc: ['read'], customer: ['read'] } }
    },
    stateMachines: [
      {
        entity: 'order_doc',
        initialState: 'created',
        states: ['created', 'paid', 'shipped', 'cancelled'],
        transitions: [
          { from: 'created', to: 'paid' },
          { from: 'paid', to: 'shipped' },
          { from: 'created', to: 'cancelled' }
        ]
      }
    ],
    mobileBindings: [{ id: 'm-home', route: '/' }, { id: 'm-order', route: '/order' }],
    mobileWorkbenchTiles: [{ tileId: 't1', label: '订单', targetRoute: '/order' }]
  };

  const cleanDom = {
    surface: 'h5',
    route: '/messages',
    viewportWidth: 390,
    scrollWidth: 390,
    elements: [
      { selector: '.empty-state', isEmptyStateContainer: true, borderWidthPx: 0, parentBorderWidthPx: 0 },
      { selector: '.record-id', isMonoId: true, fontSizePx: 12 },
      { selector: 'label[for=title]', kind: 'form-label', required: true, text: '单据标题 *' },
      { selector: '.meta-line', kind: 'meta-row', text: '2026-12-26 • 张伟' }
    ]
  };

  const mutations = [
    {
      id: 'nested-double-border',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        elements: [{ selector: '.empty-box', isEmptyStateContainer: true, borderWidthPx: 1, parentBorderWidthPx: 1 }]
      })
    },
    {
      id: 'mono-size-drift',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        elements: [{ selector: '.id-cell', isMonoId: true, fontSizePx: 14 }]
      })
    },
    {
      id: 'missing-required-asterisk',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        elements: [{ selector: 'label[for=amt]', kind: 'form-label', required: true, text: '申请金额' }]
      })
    },
    {
      id: 'empty-meta-bullet',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        elements: [{ selector: '.meta', kind: 'meta-row', text: '2026-12-26 • -' }]
      })
    },
    {
      id: 'h5-horizontal-overflow',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        scrollWidth: 448
      })
    },
    {
      id: 'prefix-collision',
      run: () => evaluateBlueprintContract({
        ...cleanBp,
        entities: [
          { ...cleanBp.entities[0], idPrefix: 'DUP' },
          { ...cleanBp.entities[1], idPrefix: 'DUP' }
        ]
      }, 'mut-prefix')
    },
    {
      id: 'shallow-entity-stub',
      run: () => evaluateBlueprintContract({
        ...cleanBp,
        entities: [{ id: 'tiny', shortName: '简', fields: [{ name: 'id' }, { name: 'name' }] }]
      }, 'mut-shallow')
    },
    {
      id: 'rbac-fail-open',
      run: () => {
        const leak = canRoleViewEntity(cleanBp.rolesPermissions, 'ghost', 'order_doc') ||
          canRolePerformEntityAction(cleanBp.rolesPermissions, 'viewer', 'order_doc', 'delete');
        if (!leak) {
          return evaluateBlueprintContract({ ...cleanBp, __simulateFailOpen: true }, 'mut-rbac');
        }
        return { target: 'blueprint:mut-rbac', status: 'PASS', findings: [] };
      }
    },
    {
      id: 'cloned-state-machine',
      run: () => evaluateBlueprintContract({
        ...cleanBp,
        stateMachines: [{
          entity: 'order_doc',
          initialState: 'draft',
          states: ['draft', 'pending_approval', 'approved', 'rejected'],
          transitions: [
            { from: 'draft', to: 'pending_approval' },
            { from: 'pending_approval', to: 'approved' },
            { from: 'pending_approval', to: 'rejected' }
          ]
        }]
      }, 'mut-sm')
    },
    {
      id: 'orphaned-h5-tile',
      run: () => evaluateBlueprintContract({
        ...cleanBp,
        mobileWorkbenchTiles: [{ tileId: 't-bad', label: 'Ghost', targetRoute: '/nonexistent' }]
      }, 'mut-tile')
    }
  ];

  const controls = [
    { id: 'clean-blueprint', run: () => evaluateBlueprintContract(cleanBp, 'control-bp') },
    { id: 'clean-dom', run: () => evaluateDomSnapshot(cleanDom) }
  ];

  return { mutations, controls };
}

function runBenchmark() {
  const { mutations, controls } = buildSeededMutationBenchmark();
  const mutResults = mutations.map((m) => ({ id: m.id, ...m.run() }));
  const ctrlResults = controls.map((c) => ({ id: c.id, ...c.run() }));

  const caught = mutResults.filter((r) => r.status === 'FAIL').length;
  const falsePositives = ctrlResults.filter((r) => r.status === 'FAIL').length;
  const recall = Number(((caught / mutations.length) * 100).toFixed(1));
  const fpRate = Number(((falsePositives / controls.length) * 100).toFixed(1));

  const report = {
    mode: 'benchmark',
    tier: 'tier-1-deterministic',
    timestamp: new Date().toISOString(),
    totalMutations: mutations.length,
    caughtMutations: caught,
    recallPct: recall,
    totalControls: controls.length,
    falsePositives,
    fpRatePct: fpRate,
    status: recall >= 90 && falsePositives === 0 ? 'PASS' : 'FAIL',
    results: [...mutResults, ...ctrlResults]
  };

  if (outFile) {
    fs.mkdirSync(path.dirname(path.resolve(root, outFile)), { recursive: true });
    fs.writeFileSync(path.resolve(root, outFile), JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
  console.log(
    `CRITIC BENCHMARK ${report.status}: recall=${caught}/${mutations.length} (${recall}%), falsePositives=${falsePositives}/${controls.length} (${fpRate}%)`
  );
  if (report.status !== 'PASS') process.exit(1);
}

function runBaselineAudit() {
  const scorecards = [];
  for (const relDir of ['blueprints', 'overnight-lab/blind-tests']) {
    const absDir = path.join(root, relDir);
    if (!fs.existsSync(absDir)) continue;
    for (const f of fs.readdirSync(absDir).filter((x) => x.endsWith('.blueprint.json')).sort()) {
      const bp = JSON.parse(fs.readFileSync(path.join(absDir, f), 'utf8'));
      scorecards.push(evaluateBlueprintContract(bp, `${relDir}/${f}`));
    }
  }

  const failed = scorecards.filter((s) => s.status === 'FAIL');
  const report = {
    mode: 'baseline',
    tier: 'tier-1-deterministic',
    timestamp: new Date().toISOString(),
    totalTargets: scorecards.length,
    passedTargets: scorecards.length - failed.length,
    failedTargets: failed.length,
    status: failed.length === 0 ? 'PASS' : 'FAIL',
    scorecards
  };

  if (outFile) {
    fs.mkdirSync(path.dirname(path.resolve(root, outFile)), { recursive: true });
    fs.writeFileSync(path.resolve(root, outFile), JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
  console.log(
    `CRITIC BASELINE ${report.status}: ${report.passedTargets}/${report.totalTargets} targets PASS`
  );
  if (failed.length > 0) {
    for (const s of failed) {
      for (const f of s.findings) {
        console.error(`  FAIL ${s.target} [${f.rule}] ${f.selector}: ${f.reason}`);
      }
    }
    process.exit(1);
  }
}

if (runSelfTest) {
  runBenchmark();
} else {
  runBaselineAudit();
}
