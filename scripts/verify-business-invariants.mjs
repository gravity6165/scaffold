import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VALID_WHEN_OPS = new Set([
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'in',
  'notIn',
  'contains',
  'exists',
  'isEmpty',
  '==',
  '!=',
  '>',
  '>=',
  '<',
  '<='
]);

const DEFAULT_GLOBAL_CONTEXT_FIELDS = new Set([
  'now',
  'currentTime',
  'currentRole',
  'role',
  'actorRole',
  'tenantId',
  'submittedAfterCutoff',
  'dailyCutoffTime'
]);

function collectEntityFieldNames(entity) {
  const names = new Set();
  if (!entity || typeof entity !== 'object') {
    return names;
  }
  const fields = Array.isArray(entity.fields) ? entity.fields : [];
  for (const field of fields) {
    if (typeof field === 'string' && field.trim()) {
      names.add(field.trim());
    } else if (field && typeof field === 'object') {
      const candidate = field.id || field.name || field.key || field.field;
      if (typeof candidate === 'string' && candidate.trim()) {
        names.add(candidate.trim());
      }
    }
  }
  const subTables = Array.isArray(entity.subTables) ? entity.subTables : [];
  for (const st of subTables) {
    if (st && typeof st.id === 'string' && st.id.trim()) {
      names.add(st.id.trim());
    }
    if (st && Array.isArray(st.fields)) {
      for (const sf of st.fields) {
        if (typeof sf === 'string' && sf.trim()) {
          names.add(sf.trim());
        } else if (sf && typeof sf === 'object') {
          const candidate = sf.id || sf.name || sf.key || sf.field;
          if (typeof candidate === 'string' && candidate.trim()) {
            names.add(candidate.trim());
          }
        }
      }
    }
  }
  const attachments = Array.isArray(entity.attachments) ? entity.attachments : [];
  for (const att of attachments) {
    if (att && typeof att.id === 'string' && att.id.trim()) {
      names.add(att.id.trim());
    }
  }
  const snapFields = Array.isArray(entity.snapshotFields) ? entity.snapshotFields : [];
  for (const sf of snapFields) {
    if (sf && typeof sf.field === 'string' && sf.field.trim()) {
      names.add(sf.field.trim());
    }
  }
  return names;
}

function validateWhenAst(ast, knownFields, contextLabel, violations) {
  if (typeof ast === 'string') {
    const trimmed = ast.trim();
    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_.]*)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
    if (!match) {
      violations.push({
        gate: 'INV-WHEN-AST',
        target: contextLabel,
        message: `invalid when expression "${trimmed}"`
      });
      return;
    }
    const fieldName = match[1];
    const baseField = fieldName.split('.')[0];
    if (
      knownFields &&
      knownFields.size > 0 &&
      !knownFields.has(fieldName) &&
      !knownFields.has(baseField) &&
      !DEFAULT_GLOBAL_CONTEXT_FIELDS.has(baseField)
    ) {
      violations.push({
        gate: 'INV-WHEN-AST',
        target: contextLabel,
        message: `when rule references unknown field "${fieldName}"`
      });
    }
    return;
  }
  if (!ast || typeof ast !== 'object' || Array.isArray(ast)) {
    violations.push({
      gate: 'INV-WHEN-AST',
      target: contextLabel,
      message: 'when rule AST must be a non-null plain object or comparison expression string'
    });
    return;
  }
  if (Array.isArray(ast.all)) {
    if (ast.all.length === 0) {
      violations.push({
        gate: 'INV-WHEN-AST',
        target: contextLabel,
        message: 'when.all must be a non-empty array'
      });
      return;
    }
    ast.all.forEach((child, idx) => validateWhenAst(child, knownFields, `${contextLabel}.all[${idx}]`, violations));
    return;
  }
  if (Array.isArray(ast.any)) {
    if (ast.any.length === 0) {
      violations.push({
        gate: 'INV-WHEN-AST',
        target: contextLabel,
        message: 'when.any must be a non-empty array'
      });
      return;
    }
    ast.any.forEach((child, idx) => validateWhenAst(child, knownFields, `${contextLabel}.any[${idx}]`, violations));
    return;
  }
  if (ast.not !== undefined) {
    validateWhenAst(ast.not, knownFields, `${contextLabel}.not`, violations);
    return;
  }
  const fieldName = typeof ast.field === 'string' ? ast.field.trim() : '';
  const op = typeof ast.op === 'string' ? ast.op.trim() : (typeof ast.operator === 'string' ? ast.operator.trim() : '');
  if (!fieldName) {
    violations.push({
      gate: 'INV-WHEN-AST',
      target: contextLabel,
      message: 'when leaf node missing required "field" string'
    });
    return;
  }
  if (!op || !VALID_WHEN_OPS.has(op)) {
    violations.push({
      gate: 'INV-WHEN-AST',
      target: contextLabel,
      message: `when leaf node has invalid operator "${op}"`
    });
    return;
  }
  if (op !== 'exists' && op !== 'isEmpty' && ast.value === undefined && ast.values === undefined) {
    violations.push({
      gate: 'INV-WHEN-AST',
      target: contextLabel,
      message: `when leaf node "${fieldName} ${op}" missing value/values`
    });
  }
  const baseField = fieldName.split('.')[0];
  if (
    knownFields &&
    knownFields.size > 0 &&
    !knownFields.has(fieldName) &&
    !knownFields.has(baseField) &&
    !DEFAULT_GLOBAL_CONTEXT_FIELDS.has(baseField)
  ) {
    violations.push({
      gate: 'INV-WHEN-AST',
      target: contextLabel,
      message: `when rule references unknown field "${fieldName}"`
    });
  }
}

function getEntityTopology(entity) {
  if (!entity || typeof entity !== 'object') {
    return '';
  }
  if (typeof entity.topology === 'string' && entity.topology.trim()) {
    return entity.topology.trim();
  }
  if (typeof entity.cardinality === 'string' && entity.cardinality.trim()) {
    return entity.cardinality.trim();
  }
  return '';
}

function hasAttachmentGuard(blueprint, rules, entity, attachment) {
  const entityId = String(entity?.id || '');
  const attId = String(attachment?.id || '');
  const attName = String(attachment?.name || '');
  if (attachment?.blockingGuard || attachment?.requiredGuard || attachment?.guard) {
    return true;
  }
  const stateMachines = Array.isArray(blueprint?.stateMachines) ? blueprint.stateMachines : [];
  for (const sm of stateMachines) {
    if (sm?.entity !== entityId) {
      continue;
    }
    const transitions = Array.isArray(sm?.transitions) ? sm.transitions : [];
    for (const tr of transitions) {
      const guardText = JSON.stringify(tr || {});
      if (tr?.guard || tr?.guards || guardText.includes(attId) || (attName && guardText.includes(attName))) {
        return true;
      }
    }
  }
  const ruleSources = [
    ...(Array.isArray(blueprint?.businessRules) ? blueprint.businessRules : []),
    ...(Array.isArray(rules?.policyRules) ? rules.policyRules : []),
    ...(Array.isArray(rules?.referenceOracleRules) ? rules.referenceOracleRules : []),
    ...(Array.isArray(rules?.guards) ? rules.guards : [])
  ];
  for (const rule of ruleSources) {
    const affected = Array.isArray(rule?.affectedEntities) ? rule.affectedEntities : [];
    const ruleText = JSON.stringify(rule || {});
    if (affected.includes(entityId)) {
      if (ruleText.includes(attId) || (attName && ruleText.includes(attName)) || /附件|资质|证照|留样|照片|签字|拦截|必填|required|guard|block/i.test(ruleText)) {
        return true;
      }
    }
    if (ruleText.includes(attId) || (entityId && ruleText.includes(entityId) && /附件|资质|证照|留样|照片|签字|拦截|必填|guard|block/i.test(ruleText))) {
      return true;
    }
  }
  const workflows = Array.isArray(blueprint?.workflows) ? blueprint.workflows : [];
  for (const wf of workflows) {
    const wfText = JSON.stringify(wf || {});
    if (wfText.includes(attId) || (attName && wfText.includes(attName))) {
      return true;
    }
  }
  return false;
}

export function verifyBlueprintInvariants(blueprint, rules = null, label = 'blueprint') {
  const violations = [];
  if (!blueprint || typeof blueprint !== 'object') {
    violations.push({
      gate: 'INV-SCHEMA',
      target: label,
      message: 'blueprint JSON must be a non-null object'
    });
    return violations;
  }
  const entities = Array.isArray(blueprint.entities) ? blueprint.entities : [];
  const entityMap = new Map();
  const entityFieldMap = new Map();
  const allFields = new Set();
  for (const entity of entities) {
    if (entity && typeof entity.id === 'string') {
      entityMap.set(entity.id, entity);
      const fSet = collectEntityFieldNames(entity);
      entityFieldMap.set(entity.id, fSet);
      for (const f of fSet) {
        allFields.add(f);
      }
    }
  }
  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  const mockRelations = Array.isArray(blueprint.mockRelations) ? blueprint.mockRelations : [];
  const hasSchemaV21 = typeof blueprint.schemaVersion === 'string' && blueprint.schemaVersion >= '2.1.0';

  for (const entity of entities) {
    const entityId = String(entity?.id || '<unnamed>');
    const topology = getEntityTopology(entity);
    const isOneToMany = topology === '1:N' || topology === '1:N:M';
    const subTables = Array.isArray(entity?.subTables) ? entity.subTables : [];

    if (isOneToMany && (hasSchemaV21 || subTables.length > 0)) {
      if (subTables.length === 0) {
        violations.push({
          gate: 'INV-SUBTABLE',
          target: `${label}:${entityId}`,
          message: `${topology} entity "${entityId}" must declare non-empty subTables[]`
        });
      }
      const hasBinding = pcBindings.some((b) => {
        if (!b || typeof b !== 'object') {
          return false;
        }
        const ents = Array.isArray(b.entities) ? b.entities : [];
        return b.primaryEntity === entityId || ents.includes(entityId);
      });
      if (!hasBinding) {
        violations.push({
          gate: 'INV-SUBTABLE',
          target: `${label}:${entityId}`,
          message: `${topology} entity "${entityId}" must have >= 1 pcBindings entry`
        });
      }
    }

    const attachments = Array.isArray(entity?.attachments) ? entity.attachments : [];
    for (const att of attachments) {
      if (att && att.required === true) {
        if (!hasAttachmentGuard(blueprint, rules, entity, att)) {
          violations.push({
            gate: 'INV-ATTACHMENT-GUARD',
            target: `${label}:${entityId}.${String(att.id || '<unnamed>')}`,
            message: `required attachment "${String(att.id || '')}" on "${entityId}" lacks a blocking rule or transition guard`
          });
        }
      }
    }

    const isEffectiveDated = topology === 'effective-dated' || entity?.temporalMode === 'effective-dated';
    if (isEffectiveDated) {
      const temporalMode = typeof entity?.temporalMode === 'string' ? entity.temporalMode.trim() : '';
      if (!temporalMode) {
        violations.push({
          gate: 'INV-TEMPORAL',
          target: `${label}:${entityId}`,
          message: `effective-dated entity "${entityId}" must declare temporalMode`
        });
      }
      const cascadeRel = mockRelations.find(
        (rel) => rel && (rel.from === entityId || rel.to === entityId) && rel.deletePolicy === 'cascade'
      );
      if (cascadeRel) {
        violations.push({
          gate: 'INV-TEMPORAL',
          target: `${label}:${entityId}`,
          message: `effective-dated entity "${entityId}" must not use destructive deletePolicy "cascade" on relation ${String(cascadeRel.from)}->${String(cascadeRel.to)}`
        });
      }
    }

    if (topology === 'tree') {
      const parentKey =
        entity?.treeConfig?.parentField ||
        entity?.treeConfig?.parentKey ||
        entity?.parentField ||
        entity?.parentKey ||
        entity?.hierarchyKey;
      if (typeof parentKey !== 'string' || parentKey.trim().length === 0) {
        violations.push({
          gate: 'INV-TREE',
          target: `${label}:${entityId}`,
          message: `tree entity "${entityId}" must declare a parent-child hierarchy key (treeConfig.parentField)`
        });
      }
    }

    const entityFields = entityFieldMap.get(entityId) || allFields;
    const fields = Array.isArray(entity?.fields) ? entity.fields : [];
    for (const field of fields) {
      if (field && typeof field === 'object' && field.when !== undefined) {
        const fname = field.id || field.name || field.key || '<field>';
        validateWhenAst(field.when, entityFields, `${label}:${entityId}.fields.${String(fname)}.when`, violations);
      }
    }
    for (const st of subTables) {
      if (st && typeof st === 'object' && st.when !== undefined) {
        validateWhenAst(st.when, entityFields, `${label}:${entityId}.subTables.${String(st.id || '<st>')}.when`, violations);
      }
    }
  }

  const stateMachines = Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : [];
  for (const sm of stateMachines) {
    const entityId = String(sm?.entity || '');
    const known = entityFieldMap.get(entityId) || allFields;
    const transitions = Array.isArray(sm?.transitions) ? sm.transitions : [];
    for (const tr of transitions) {
      if (tr && tr.when !== undefined) {
        validateWhenAst(tr.when, known, `${label}:stateMachine.${entityId}.${String(tr.action || '<action>')}.when`, violations);
      }
    }
  }

  const ruleLists = [
    { key: 'blueprint.businessRules', list: blueprint.businessRules },
    { key: 'rules.policyRules', list: rules?.policyRules },
    { key: 'rules.conditionalRules', list: rules?.conditionalRules },
    { key: 'rules.whenRules', list: rules?.whenRules }
  ];
  for (const { key, list } of ruleLists) {
    if (!Array.isArray(list)) {
      continue;
    }
    list.forEach((rule, idx) => {
      if (rule && rule.when !== undefined) {
        const affected = Array.isArray(rule.affectedEntities) ? rule.affectedEntities : [];
        let known = allFields;
        if (affected.length === 1 && entityFieldMap.has(affected[0])) {
          known = entityFieldMap.get(affected[0]);
        } else if (affected.length > 1) {
          known = new Set();
          for (const entId of affected) {
            const entFields = entityFieldMap.get(entId);
            if (entFields) {
              for (const f of entFields) {
                known.add(f);
              }
            }
          }
        }
        const rid = rule.ruleId || rule.id || String(idx);
        validateWhenAst(rule.when, known, `${label}:${key}[${String(rid)}].when`, violations);
      }
    });
  }

  return violations;
}

function discoverBlueprintFiles(blueprintsDir) {
  if (!fs.existsSync(blueprintsDir)) {
    return [];
  }
  return fs
    .readdirSync(blueprintsDir)
    .filter((f) => f.endsWith('.blueprint.json'))
    .sort()
    .map((f) => path.join(blueprintsDir, f));
}

function resolveRulesPath(blueprintPath) {
  return blueprintPath.replace(/\.blueprint\.json$/, '.rules.json');
}

function runSelfTest() {
  const validBp = {
    schemaVersion: '2.1.0',
    id: 'synthetic-domain',
    entities: [
      {
        id: 'category_tree',
        topology: 'tree',
        treeConfig: { parentField: 'parentId' },
        fields: [{ id: 'parentId' }, { id: 'name' }]
      },
      {
        id: 'price_card',
        topology: 'effective-dated',
        temporalMode: 'effective-dated',
        fields: [{ id: 'effectiveFrom' }, { id: 'price' }]
      },
      {
        id: 'order_doc',
        topology: '1:N',
        fields: [{ id: 'orderNo' }, { id: 'amount' }, { id: 'reason', when: { field: 'amount', op: 'gt', value: 100 } }],
        subTables: [{ id: 'lines', fields: ['sku', 'qty'] }],
        attachments: [{ id: 'receipt', name: '凭证', required: true }]
      }
    ],
    pcBindings: [{ moduleId: 'orders', primaryEntity: 'order_doc', entities: ['order_doc'] }],
    stateMachines: [
      {
        entity: 'order_doc',
        transitions: [{ from: 'draft', to: 'submitted', action: 'submit', guard: 'require receipt attachment' }]
      }
    ],
    mockRelations: [{ from: 'order_doc', to: 'price_card', deletePolicy: 'restrict' }]
  };
  const validRules = {
    blueprintId: 'synthetic-domain',
    policyRules: [
      {
        ruleId: 'P1',
        affectedEntities: ['order_doc'],
        when: { all: [{ field: 'amount', op: 'gte', value: 0 }] }
      }
    ]
  };
  const posViolations = verifyBlueprintInvariants(validBp, validRules, 'pos');

  const badSubtable = JSON.parse(JSON.stringify(validBp));
  badSubtable.entities[2].subTables = [];
  const rSub = verifyBlueprintInvariants(badSubtable, validRules, 'bad-subtable');

  const badAtt = JSON.parse(JSON.stringify(validBp));
  badAtt.stateMachines[0].transitions[0].guard = '';
  const rAtt = verifyBlueprintInvariants(badAtt, { policyRules: [] }, 'bad-att');

  const badTemp = JSON.parse(JSON.stringify(validBp));
  badTemp.entities[1].temporalMode = '';
  const rTemp = verifyBlueprintInvariants(badTemp, validRules, 'bad-temp');

  const badTree = JSON.parse(JSON.stringify(validBp));
  delete badTree.entities[0].treeConfig;
  const rTree = verifyBlueprintInvariants(badTree, validRules, 'bad-tree');

  const badWhen = JSON.parse(JSON.stringify(validBp));
  badWhen.entities[2].fields[2].when = { field: 'nonExistentField', op: 'gt', value: 1 };
  const rWhen = verifyBlueprintInvariants(badWhen, validRules, 'bad-when');

  const hasGate = (list, gate) => list.some((v) => v.gate === gate);
  if (
    posViolations.length !== 0 ||
    !hasGate(rSub, 'INV-SUBTABLE') ||
    !hasGate(rAtt, 'INV-ATTACHMENT-GUARD') ||
    !hasGate(rTemp, 'INV-TEMPORAL') ||
    !hasGate(rTree, 'INV-TREE') ||
    !hasGate(rWhen, 'INV-WHEN-AST')
  ) {
    console.error('SELF-TEST FAILED: verify-business-invariants', {
      posViolations,
      rSub,
      rAtt,
      rTemp,
      rTree,
      rWhen
    });
    process.exit(1);
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-selftest-'));
  try {
    const bpFile = path.join(tmpDir, 'synthetic.blueprint.json');
    fs.writeFileSync(bpFile, JSON.stringify(validBp), 'utf8');
    const found = discoverBlueprintFiles(tmpDir);
    if (found.length !== 1) {
      console.error('SELF-TEST FAILED: blueprint discovery returned', found);
      process.exit(1);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  console.log(
    'SELF-TEST PASSED: verify-business-invariants verified positive probe and caught INV-SUBTABLE, INV-ATTACHMENT-GUARD, INV-TEMPORAL, INV-TREE, INV-WHEN-AST negative probes'
  );
}

function parseCliArgs(argv) {
  let blueprintArg = null;
  let dirArg = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--blueprint' && argv[i + 1]) {
      blueprintArg = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--dir' && argv[i + 1]) {
      dirArg = argv[i + 1];
      i += 1;
    }
  }
  return { blueprintArg, dirArg };
}

const isMainModule =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
    process.exit(0);
  }
  const root = process.cwd();
  const { blueprintArg, dirArg } = parseCliArgs(process.argv.slice(2));
  const blueprintFiles = blueprintArg
    ? [path.resolve(root, blueprintArg)]
    : discoverBlueprintFiles(path.resolve(root, dirArg || 'tests/fixtures/blueprints'));

  if (blueprintFiles.length === 0) {
    console.error('INVARIANT ERROR: no *.blueprint.json files found');
    process.exit(1);
  }

  const allViolations = [];
  for (const bpPath of blueprintFiles) {
    const bp = JSON.parse(fs.readFileSync(bpPath, 'utf8'));
    const rulesPath = resolveRulesPath(bpPath);
    const rules = fs.existsSync(rulesPath) ? JSON.parse(fs.readFileSync(rulesPath, 'utf8')) : null;
    allViolations.push(...verifyBlueprintInvariants(bp, rules, path.basename(bpPath)));
  }

  if (allViolations.length > 0) {
    for (const v of allViolations) {
      console.error(`INVARIANT VIOLATION [${v.gate}] ${v.target} - ${v.message}`);
    }
    process.exit(1);
  }
  console.log(`PASS verify-business-invariants (${blueprintFiles.length} blueprints clean: ${blueprintFiles.map((f) => path.basename(f)).join(', ')})`);
}
