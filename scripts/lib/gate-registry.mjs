export const KERNEL_GATES = [
  { id: 'no-comments', script: 'scripts/verify-no-comments.mjs', tier: 'kernel', surface: 'both', watchDirs: ['apps', 'scripts'] },
  { id: 'domain-invariants', script: 'scripts/verify-domain-invariants.mjs', tier: 'kernel', surface: 'both', watchDirs: ['tests/fixtures/blueprints', 'contracts'] },
  { id: 'template-freeze', script: 'scripts/verify-template-freeze.mjs', tier: 'kernel', surface: 'both', watchDirs: ['apps/pc-admin/src/app/(admin)/templates', 'apps/h5-mobile/src/views/runtime', 'contracts'] },
  { id: 'seed-domain-purity', script: 'scripts/verify-seed-domain-purity.mjs', tier: 'kernel', surface: 'both', watchDirs: ['tests/fixtures/blueprints', 'scripts/lib'] },
  { id: 'qa-hud-parity', script: 'scripts/verify-qa-hud-parity.mjs', tier: 'kernel', surface: 'both', watchDirs: ['apps/pc-admin', 'apps/h5-mobile'] },
  { id: 'gate-integrity', script: 'scripts/verify-gate-integrity.mjs', tier: 'kernel', surface: 'both', watchDirs: ['scripts'] },
  { id: 'monolith-boundaries', script: 'scripts/verify-monolith-boundaries.mjs', tier: 'kernel', surface: 'both', watchDirs: ['scripts/compose', 'scripts/compose-from-blueprint.mjs', 'apps/pc-admin/src/components/runtime'] },
  { id: 'demo-os', script: 'scripts/verify-demo-os.mjs', tier: 'kernel', surface: 'h5', watchDirs: ['apps/h5-mobile'] },
  { id: 'react-hooks-order', script: 'scripts/verify-react-hooks-order.mjs', tier: 'kernel', surface: 'both', watchDirs: ['apps/pc-admin/src', 'apps/h5-mobile/src'] },
  { id: 'human-naming', script: 'scripts/verify-human-naming.mjs', tier: 'kernel', surface: 'both', watchDirs: ['blueprints', 'overnight-lab/blind-tests', 'apps/pc-admin/src/components/AdminShell.tsx', 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx', 'scripts'] }
];

export const PLUGIN_PACKS = {
  'ui-heuristics': [
    { id: 'copy-wall', script: 'scripts/verify-copy-wall.mjs', tier: 'ui-heuristics', surface: 'both', watchDirs: ['apps'] },
    { id: 'pc-ui-hygiene', script: 'scripts/verify-pc-ui-hygiene.mjs', tier: 'ui-heuristics', surface: 'pc', watchDirs: ['apps/pc-admin'] },
    { id: 'menu-srp', script: 'scripts/verify-menu-srp.mjs', tier: 'ui-heuristics', surface: 'both', watchDirs: ['apps/pc-admin', 'contracts'] },
    { id: 'archetype-runtime-parity', script: 'scripts/verify-archetype-runtime-parity.mjs', tier: 'ui-heuristics', surface: 'both', watchDirs: ['apps', 'contracts'] },
    { id: 'visual-qa-redlines', script: 'scripts/verify-visual-qa-redlines.mjs', tier: 'ui-heuristics', surface: 'both', watchDirs: ['apps/pc-admin', 'apps/h5-mobile', 'scripts'] },
    { id: 'h5-ui-hygiene', script: 'scripts/verify-h5-ui-hygiene.mjs', tier: 'ui-heuristics', surface: 'h5', watchDirs: ['apps/h5-mobile'] },
    { id: 'screen-srp', script: 'scripts/verify-screen-srp.mjs', tier: 'ui-heuristics', surface: 'h5', watchDirs: ['apps/h5-mobile', 'contracts'] }
  ],
  'modeling-process': [
    { id: 'domain-model', script: 'scripts/verify-domain-model.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['blueprints', 'contracts'] },
    { id: 'data-integrity', script: 'scripts/verify-data-integrity.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['blueprints', 'contracts'] },
    { id: 'spec-sync', script: 'scripts/verify-spec-sync.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['contracts', 'docs'] },
    { id: 'domain-modeling-srp', script: 'scripts/verify-domain-modeling-srp.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['blueprints', 'contracts'] },
    { id: 'domain-blueprints', script: 'scripts/verify-domain-blueprints.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['blueprints', 'contracts'] },
    { id: 'business-invariants', script: 'scripts/verify-business-invariants.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['blueprints', 'contracts'] },
    { id: 'blueprint-compiler', script: 'scripts/verify-blueprint-compiler.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['scripts/compose', 'scripts/compose-from-blueprint.mjs', 'blueprints'] },
    { id: 'template-reuse', script: 'scripts/verify-template-reuse.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['apps', 'scripts'] },
    { id: 'archetype-intelligence', script: 'scripts/verify-archetype-intelligence.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['contracts', 'scripts'] },
    { id: 'formal-invariants', script: 'scripts/verify-formal-invariants.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['contracts', 'scripts'] },
    { id: 'runtime-safety', script: 'scripts/verify-runtime-safety.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['apps'] },
    { id: 'seed-hygiene', script: 'scripts/verify-seed-hygiene.mjs --self-test', tier: 'modeling-process', surface: 'both', watchDirs: ['scripts/lib'] },
    { id: 'retired-slug-guard', script: 'scripts/verify-retired-slug-guard.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['scripts', 'blueprints', 'tests/fixtures/blueprints', 'contracts', '.github'] },
    { id: 'blind-tests-compile', script: 'scripts/verify-blind-tests-compile.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['tests/fixtures/blueprints', 'scripts'] },
    { id: 'core-mutations', script: 'scripts/verify-core-mutations.mjs', tier: 'modeling-process', surface: 'both', watchDirs: ['scripts/lib'] }
  ],
  'legacy-batches': [
    { id: 'p2-polish-gates', script: 'scripts/verify-p2-polish-gates.mjs', tier: 'legacy-batches', surface: 'both', watchDirs: ['apps', 'scripts'] },
    { id: 'batch1-contracts', script: 'scripts/verify-batch1-contracts.mjs', tier: 'legacy-batches', surface: 'both', watchDirs: ['contracts'] },
    { id: 'batch2-pc', script: 'scripts/verify-batch2-pc.mjs', tier: 'legacy-batches', surface: 'pc', watchDirs: ['apps/pc-admin', 'contracts'] },
    { id: 'batch3-h5', script: 'scripts/verify-batch3-h5.mjs', tier: 'legacy-batches', surface: 'h5', watchDirs: ['apps/h5-mobile', 'contracts'] },
    { id: 'round-a-rsi', script: 'scripts/verify-round-a-rsi.mjs', tier: 'legacy-batches', surface: 'both', watchDirs: ['scripts', 'contracts'] },
    { id: 'form-and-alias-gaps', script: 'scripts/verify-form-and-alias-gaps.mjs', tier: 'legacy-batches', surface: 'both', watchDirs: ['apps', 'contracts'] }
  ],
  'critic-suite': [
    { id: 'critic-calibration', script: 'scripts/verify-critic-calibration.mjs', tier: 'critic-suite', surface: 'both', watchDirs: ['contracts', 'scripts'] },
    { id: 'interaction-keyframes', script: 'scripts/verify-interaction-keyframes.mjs', tier: 'critic-suite', surface: 'both', watchDirs: ['apps'] },
    { id: 'autonomous-critic', script: 'scripts/run-autonomous-critic.mjs', tier: 'critic-suite', surface: 'both', watchDirs: ['apps'] }
  ]
};

export const ALL_MANAGED_GATES = [
  ...KERNEL_GATES,
  ...Object.values(PLUGIN_PACKS).flat()
];

export const PURE_STATIC_WATCH_MAP = Object.fromEntries(
  ALL_MANAGED_GATES
    .filter((g) => Array.isArray(g.watchDirs) && g.watchDirs.length > 0 && !g.script.includes(' '))
    .filter((g) => g.tier !== 'critic-suite' && g.id !== 'blind-tests-compile' && g.id !== 'blueprint-compiler' && g.id !== 'template-reuse')
    .map((g) => [g.script, g.watchDirs])
);

function matchesSurface(entry, surfaces = { pc: true, h5: true }) {
  if (entry.surface === 'pc') return surfaces.pc !== false;
  if (entry.surface === 'h5') return surfaces.h5 !== false;
  return true;
}

export function resolveActiveGates(config = {}) {
  const profile = config.profile === 'kernel' ? 'kernel' : 'full';
  const surfaces = { pc: true, h5: true, ...(config.surfaces || {}) };
  const selected = [];
  const pushUnique = (script) => {
    if (script && !selected.includes(script)) selected.push(script);
  };

  for (const entry of KERNEL_GATES) {
    if (matchesSurface(entry, surfaces)) pushUnique(entry.script);
  }

  const packNames = profile === 'full'
    ? Object.keys(PLUGIN_PACKS)
    : [];

  const rawPlugins = [
    ...(Array.isArray(config.plugins) ? config.plugins : []),
    ...(Array.isArray(config.extraGates) ? config.extraGates : [])
  ];

  for (const name of packNames) {
    for (const entry of PLUGIN_PACKS[name] || []) {
      if (matchesSurface(entry, surfaces)) pushUnique(entry.script);
    }
  }

  for (const item of rawPlugins) {
    const cleaned = String(item || '').trim();
    if (!cleaned) continue;
    if (PLUGIN_PACKS[cleaned]) {
      for (const entry of PLUGIN_PACKS[cleaned]) {
        if (matchesSurface(entry, surfaces)) pushUnique(entry.script);
      }
    } else {
      pushUnique(cleaned);
    }
  }

  return selected;
}
