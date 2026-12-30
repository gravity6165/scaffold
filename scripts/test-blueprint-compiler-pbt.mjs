import { createRequire } from 'node:module';
import {
  collectAppendOnlyEntities,
  collectEntityUniqueFields,
  compileDeclarativeOrchestrations,
  compileRowScopeRules,
  inferOrchestrationKind,
  normalizeStateMachinesWithGuards
} from './compose/orchestration-compiler.mjs';
import {
  buildCreateButtonLabel,
  generateH5RoutesTs,
  generateMobileWorkbenchTilesTs,
  generatePcRoutesTs,
  normalizeBottomTabs,
  normalizeWorkbenchTiles
} from './compose/routes-and-tiles.mjs';
import {
  deriveShortTileLabel,
  resolveConciseTileLabel,
  resolveTileCategory
} from './compose/tile-label-utils.mjs';

const require = createRequire(import.meta.url);
let fc;
try {
  fc = require('fast-check');
} catch {
  fc = require('/tmp/fc-pilot/node_modules/fast-check');
}

const SEED = 42;
const CJK_ARB = fc
  .array(fc.integer({ min: 0x4e00, max: 0x4e30 }), { minLength: 1, maxLength: 10 })
  .map((codes) => String.fromCharCode(...codes));
const HAS_CJK = /[\u4e00-\u9fff]/;

const MALFORMED_BP_ARB = fc.oneof(
  fc.constant(null),
  fc.constant(undefined),
  fc.record({
    stateMachines: fc.array(
      fc.oneof(
        fc.constant(null),
        fc.record({
          entity: fc.oneof(fc.string({ maxLength: 10 }), fc.constant(null)),
          transitions: fc.array(
            fc.oneof(fc.constant(null), fc.record({ from: fc.string({ maxLength: 8 }), to: fc.string({ maxLength: 8 }) })),
            { maxLength: 3 }
          )
        })
      ),
      { maxLength: 3 }
    ),
    pcBindings: fc.array(
      fc.oneof(fc.constant(null), fc.record({ moduleName: fc.string({ maxLength: 12 }), route: fc.string({ maxLength: 12 }) })),
      { maxLength: 3 }
    ),
    mobileBindings: fc.array(
      fc.oneof(fc.constant(null), fc.record({ moduleName: fc.string({ maxLength: 12 }), route: fc.string({ maxLength: 12 }) })),
      { maxLength: 3 }
    ),
    mobileWorkbenchTiles: fc.array(
      fc.oneof(fc.constant(null), fc.record({ label: CJK_ARB, targetRoute: fc.string({ maxLength: 10 }) })),
      { maxLength: 3 }
    )
  })
);

function runSuite() {
  const t0 = Date.now();
  const results = [];
  const check = (name, prop, numRuns = 1000) => {
    try {
      fc.assert(prop, { seed: SEED, numRuns });
      results.push({ name, ok: true });
      console.log(`PASS ${name} (seed=${SEED} numRuns=${numRuns})`);
    } catch (err) {
      results.push({ name, ok: false, error: err.message.split('\n').slice(0, 4).join(' | ') });
      console.error(`FAIL ${name}: ${err.message.split('\n').slice(0, 4).join(' | ')}`);
    }
  };

  check('C1_malformed_blueprints_never_throw', fc.property(MALFORMED_BP_ARB, (bp) => {
    compileDeclarativeOrchestrations(bp, { strict: false });
    collectEntityUniqueFields(bp);
    collectAppendOnlyEntities(bp);
    compileRowScopeRules(bp);
    normalizeStateMachinesWithGuards(bp);
    generatePcRoutesTs(bp, {});
    generateH5RoutesTs(bp, {});
    normalizeBottomTabs(bp);
    normalizeWorkbenchTiles(bp);
    generateMobileWorkbenchTilesTs(bp);
    return true;
  }), 500);

  check('C2_short_tile_label_bounds_and_idempotent', fc.property(CJK_ARB, fc.option(CJK_ARB, { nil: undefined }), (label, explicit) => {
    const out = deriveShortTileLabel(label, explicit);
    const twice = deriveShortTileLabel(out, undefined);
    return (!HAS_CJK.test(out) || out.length <= 4) && twice === out;
  }), 1500);

  check('C3_create_button_no_double_prefix', fc.property(CJK_ARB, (name) => {
    const out1 = buildCreateButtonLabel(`新增${name}`);
    const out2 = buildCreateButtonLabel(name);
    return !out1.startsWith('新增新增') && !out2.startsWith('新增新增');
  }), 1000);

  check('C4_resolve_concise_tile_null_entityMap_safe', fc.property(
    fc.record({ targetEntity: fc.string({ maxLength: 8 }), label: fc.string({ maxLength: 8 }) }),
    fc.constantFrom(null, undefined),
    (tile, mapVal) => typeof resolveConciseTileLabel(tile, mapVal, []) === 'string'
  ), 500);

  check('C5_orchestration_kind_and_tile_category_codomain', fc.property(fc.string({ maxLength: 16 }), (raw) => {
    const kind = inferOrchestrationKind(raw);
    const validKind = kind === null || ['deduct_field', 'increase_field', 'sync_status', 'create_entity'].includes(kind);
    const cat = resolveTileCategory({ label: raw }, 'core', 'operate', raw);
    const validCat = ['基础档案', '业务流转', '审批协同', '质检安全'].includes(cat);
    return validKind && validCat;
  }), 1000);

  const mutatedShort = (label) => {
    const raw = String(label || '').trim();
    return raw.length <= 6 ? raw : raw.slice(0, 6);
  };
  let shrunk = null;
  try {
    fc.assert(
      fc.property(CJK_ARB, (label) => mutatedShort(label).length <= 4),
      { seed: SEED, numRuns: 500 }
    );
  } catch (err) {
    const m = err.message.match(/Counterexample:\s*(\[[^\n]+\])/);
    shrunk = m ? m[1] : 'caught';
  }
  const mOk = shrunk !== null;
  results.push({ name: 'M1_tile_limit_mutation_shrink', ok: mOk });
  console.log(`${mOk ? 'PASS' : 'FAIL'} M1_tile_limit_mutation_shrink (counterexample=${shrunk})`);

  const elapsedMs = Date.now() - t0;
  const failed = results.filter((r) => !r.ok);
  console.log(`Compiler PBT summary: ${results.length - failed.length}/${results.length} passed in ${elapsedMs}ms (budget <= 5000ms)`);
  if (failed.length > 0 || elapsedMs > 5000) process.exit(1);
}

runSuite();
