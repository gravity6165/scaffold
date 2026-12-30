import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const TARGET_FILE = path.join(ROOT, 'apps', 'pc-admin', 'src', 'components', 'runtime', 'evaluateCondition.ts');

const require = createRequire(import.meta.url);
let fc;
try {
  fc = require('fast-check');
} catch {
  fc = require('/tmp/fc-pilot/node_modules/fast-check');
}

function loadEvaluateCondition(sourceOverride = null) {
  const src = sourceOverride ?? fs.readFileSync(TARGET_FILE, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', transpiled);
  fn(mod.exports, mod);
  return mod.exports.evaluateCondition;
}

const OPS = ['eq', 'neq', 'in', 'nin', 'gt', 'gte', 'lt', 'lte', 'exists'];
const FIELD_ARB = fc.oneof(
  fc.constantFrom('status', 'amount', 'nested.score', 'toString', 'valueOf', 'hasOwnProperty', '__proto__', 'constructor', 'prototype', ''),
  fc.string({ minLength: 1, maxLength: 12 })
);
const SCALAR_ARB = fc.oneof(
  fc.integer({ min: -1000, max: 1000 }),
  fc.double({ noNaN: true, noDefaultInfinity: true }),
  fc.string({ maxLength: 12 }),
  fc.boolean(),
  fc.constant(null),
  fc.constant(undefined)
);
const LEAF_ARB = fc.record({
  field: FIELD_ARB,
  op: fc.constantFrom(...OPS),
  value: fc.oneof(SCALAR_ARB, fc.array(SCALAR_ARB, { maxLength: 4 }))
});
const EXPR_ARB = fc.letrec((tie) => ({
  expr: fc.oneof(
    { depthSize: 'small' },
    LEAF_ARB,
    fc.record({ not: tie('expr') }),
    fc.record({ all: fc.array(tie('expr'), { maxLength: 3 }) }),
    fc.record({ any: fc.array(tie('expr'), { maxLength: 3 }) })
  )
})).expr;
const CONTEXT_ARB = fc.dictionary(
  fc.constantFrom('status', 'amount', 'flag', 'nested', 'extra'),
  fc.oneof(SCALAR_ARB, fc.record({ score: fc.integer({ min: -100, max: 100 }) }))
);

const SEED = 42;
const NUM_RUNS = 2000;

function runSuite() {
  const t0 = Date.now();
  const evaluateCondition = loadEvaluateCondition();
  const results = [];

  const check = (name, prop) => {
    try {
      fc.assert(prop, { seed: SEED, numRuns: NUM_RUNS });
      results.push({ name, ok: true });
      console.log(`PASS ${name} (seed=${SEED} numRuns=${NUM_RUNS})`);
    } catch (err) {
      results.push({ name, ok: false, error: err.message.split('\n').slice(0, 4).join(' | ') });
      console.error(`FAIL ${name}: ${err.message.split('\n').slice(0, 4).join(' | ')}`);
    }
  };

  check('P1_never_throws', fc.property(EXPR_ARB, CONTEXT_ARB, (expr, ctx) => {
    const out = evaluateCondition(expr, ctx);
    return typeof out === 'boolean';
  }));

  check('P2_double_negation', fc.property(LEAF_ARB, CONTEXT_ARB, (leaf, ctx) => {
    return evaluateCondition({ not: { not: leaf } }, ctx) === evaluateCondition(leaf, ctx);
  }));

  check('P3_de_morgan', fc.property(LEAF_ARB, LEAF_ARB, CONTEXT_ARB, (a, b, ctx) => {
    const lhs = evaluateCondition({ not: { all: [a, b] } }, ctx);
    const rhs = evaluateCondition({ any: [{ not: a }, { not: b }] }, ctx);
    return lhs === rhs;
  }));

  check('P4_missing_key_exists_false', fc.property(FIELD_ARB, (key) => {
    return evaluateCondition({ field: key, op: 'exists' }, {}) === false;
  }));

  check('P5_input_immutable', fc.property(EXPR_ARB, CONTEXT_ARB, (expr, ctx) => {
    const beforeExpr = JSON.stringify(expr);
    const beforeCtx = JSON.stringify(ctx);
    evaluateCondition(expr, ctx);
    return JSON.stringify(expr) === beforeExpr && JSON.stringify(ctx) === beforeCtx;
  }));

  const rawSrc = fs.readFileSync(TARGET_FILE, 'utf8');
  const mutatedSrc = rawSrc.replace('return a !== null && b !== null ? a > b : false;', 'return a !== null && b !== null ? a >= b : false;');
  if (mutatedSrc === rawSrc) {
    results.push({ name: 'M1_gt_mutation_shrink', ok: false, error: 'Mutation anchor not found' });
  } else {
    const mutatedEval = loadEvaluateCondition(mutatedSrc);
    let shrunkCounterexample = null;
    try {
      fc.assert(
        fc.property(fc.integer({ min: -1000, max: 1000 }), (n) => {
          return mutatedEval({ field: 'x', op: 'gt', value: n }, { x: n }) === false;
        }),
        { seed: SEED, numRuns: 200 }
      );
    } catch (err) {
      const m = err.message.match(/Counterexample:\s*(\[[^\n]+\])/);
      shrunkCounterexample = m ? m[1] : 'caught';
    }
    const ok = shrunkCounterexample !== null;
    results.push({ name: 'M1_gt_mutation_shrink', ok, counterexample: shrunkCounterexample });
    console.log(`${ok ? 'PASS' : 'FAIL'} M1_gt_mutation_shrink (counterexample=${shrunkCounterexample})`);
  }

  const elapsedMs = Date.now() - t0;
  const failed = results.filter((r) => !r.ok);
  console.log(`PBT summary: ${results.length - failed.length}/${results.length} passed in ${elapsedMs}ms (budget <= 5000ms)`);
  if (failed.length > 0 || elapsedMs > 5000) process.exit(1);
}

runSuite();
