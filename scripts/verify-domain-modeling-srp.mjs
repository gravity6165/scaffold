import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const VALID_ENTITY_KINDS = new Set(['master', 'document', 'ledger', 'reference', 'record', 'event']);
const VALID_LEDGER_EFFECTS = new Set(['none', 'increase', 'decrease', 'reconcile_diff']);
const COMPLEX_TOPOLOGIES = new Set(['1:N', '1:N:M', 'tree', 'effective-dated', 'batch-aggregation']);
const SUBTABLE_REQUIRED_TOPOLOGIES = new Set(['1:N', '1:N:M', 'batch-aggregation']);
const VALID_TEMPORAL_MODES = new Set(['none', 'snapshot', 'effective-dated', 'versioned']);
const DRAWER_MODAL_RE = /(drawer|modal|sheet|dialog)/i;
const VALID_FLOORPLANS = new Set([
  'overview',
  'list_report',
  'worklist',
  'object_page',
  'analytical_list',
  'read_only_ledger'
]);
const VALID_MUTATION_SCOPES = new Set(['none', 'create_only', 'manage_document', 'approve_only']);
const VALID_DUTY_TYPES = new Set(['create_document', 'scan_execute', 'approve', 'query_insight']);
const FORBIDDEN_TILE_CAPABILITIES = new Set([
  'document-flow-detail',
  'entity-360',
  'operation-result',
  'system-exception-recovery',
  'notification-center',
  'profile-center',
  'app-launcher'
]);
const FORM_CAPABILITIES = new Set([
  'basic-entry-form',
  'line-item-subtable-form',
  'step-wizard',
  'form-master-detail'
]);
const FORBIDDEN_TECHNICAL_GROUPS = new Set(['事务型', '分析型', '列表页', '表单页']);
const CONJUNCTIONS = ['与', '及', '和', '、', '/', '&'];
const FORBIDDEN_LABEL_CHARS = [
  ...CONJUNCTIONS,
  '(',
  ')',
  '（',
  '）',
  '[',
  ']',
  '【',
  '】',
  ':',
  '：',
  '·',
  '—'
];
const CRITICAL_LOCK_FIELD_RE = /qty|quantity|amount|price|rate|warehouse|postingDate|account/i;
const APPROVAL_TOKEN_RE = /pending_approval|approving|approved|rejected|under_review|in_review|submitted|待审批|审批中|已审批|已驳回|审核/i;
const LABEL_CHARS_RE = /^[\u4e00-\u9fa5A-Za-z0-9]+$/;

function displayWidth(text) {
  let w = 0;
  for (const ch of String(text || '')) {
    w += /[\u4e00-\u9fa5]/.test(ch) ? 1 : 0.5;
  }
  return w;
}

function isValidChineseLabel(text) {
  if (typeof text !== 'string') {
    return false;
  }
  const trimmed = text.trim();
  if (!trimmed || !LABEL_CHARS_RE.test(trimmed)) {
    return false;
  }
  const w = displayWidth(trimmed);
  return w >= 2 && w <= 8;
}

function requiresLedger(blueprint) {
  return blueprint?.domain?.requiresLedger !== false;
}
const REQUIRED_SIX_SLICES = [
  'forwardChain',
  'reverseAndExceptionChain',
  'financialAndReconciliationLoop',
  'coreDimensionsAndStateMachines',
  'riskControlAndInternalFlow',
  'masterDataAndGovernance'
];
const REQUIRED_REDTEAM_CHECKS = [
  'reverseDeadEnds',
  'accountingBalance',
  'exceptionHandling',
  'masterDataCoverage'
];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function makeViolation(code, targetPath, message, remediation) {
  return {
    code,
    path: targetPath,
    message,
    remediation
  };
}

function hasConjunction(text) {
  return CONJUNCTIONS.some((token) => text.includes(token));
}

function hasForbiddenLabelChar(text) {
  return FORBIDDEN_LABEL_CHARS.some((token) => text.includes(token));
}

function extractFieldName(field) {
  if (typeof field === 'string') {
    return field;
  }
  if (field && typeof field === 'object') {
    return field.name || field.id || field.key || '';
  }
  return '';
}

function isNestedObjectArrayField(field) {
  if (!field || typeof field !== 'object') {
    return false;
  }
  const typeText = String(field.type || '').toLowerCase().replace(/\s+/g, '');
  if (typeText === 'array<object>' || typeText === 'object[]') {
    return true;
  }
  if (typeText === 'array') {
    const items = field.items;
    if (typeof items === 'string' && items.toLowerCase() === 'object') {
      return true;
    }
    if (items && typeof items === 'object' && String(items.type || '').toLowerCase() === 'object') {
      return true;
    }
  }
  return field.isNestedDocument === true;
}

function isApprovalStateMachine(sm) {
  const states = Array.isArray(sm.states) ? sm.states : [];
  if (states.length > 2) {
    return true;
  }
  for (const state of states) {
    const label = typeof state === 'string' ? state : `${state?.id || ''} ${state?.label || ''}`;
    if (APPROVAL_TOKEN_RE.test(label)) {
      return true;
    }
  }
  const transitions = Array.isArray(sm.transitions) ? sm.transitions : [];
  for (const tr of transitions) {
    const text = `${tr?.action || ''} ${tr?.event || ''} ${tr?.from || ''} ${tr?.to || ''}`;
    if (/approve|reject|approval|submit_for_approval/i.test(text)) {
      return true;
    }
  }
  return false;
}

function extractValidRoles(blueprint) {
  const roles = new Set();
  if (Array.isArray(blueprint.roles)) {
    for (const role of blueprint.roles) {
      if (typeof role === 'string' && role.trim()) {
        roles.add(role.trim());
      } else if (role && typeof role === 'object' && isNonEmptyString(role.id)) {
        roles.add(role.id.trim());
      }
    }
  }
  return roles;
}

function validateEventStorm(blueprint, eventStorm, bpPath, esPath, entityMap, violations) {
  if (!eventStorm || typeof eventStorm !== 'object') {
    violations.push(
      makeViolation(
        'B0-1-MISSING-FILE',
        esPath,
        'Companion Event Storming file is missing or invalid JSON.',
        `Create ${esPath} with pivotalNodes[], policies[], readModels[], hotSpots[], and gateChecklist[].`
      )
    );
    return;
  }

  const pivotalNodes = eventStorm.pivotalNodes;
  if (!Array.isArray(pivotalNodes) || pivotalNodes.length === 0) {
    violations.push(
      makeViolation(
        'B0-1-PIVOTAL-NODES',
        `${esPath}#pivotalNodes`,
        'event-storm pivotalNodes[] must be a non-empty array.',
        'Add at least one pivotal node describing nodeId, domainEvent, command, actorRoles[], targetDocumentEntity, and ledgerEffectSummary.'
      )
    );
  } else {
    pivotalNodes.forEach((node, idx) => {
      const nodePath = `${esPath}#pivotalNodes[${idx}]`;
      const missingFields = [];
      if (!isNonEmptyString(node?.nodeId)) missingFields.push('nodeId');
      if (!isNonEmptyString(node?.domainEvent)) missingFields.push('domainEvent');
      if (!isNonEmptyString(node?.command)) missingFields.push('command');
      if (!Array.isArray(node?.actorRoles) || node.actorRoles.length === 0) missingFields.push('actorRoles[]');
      if (!isNonEmptyString(node?.targetDocumentEntity)) missingFields.push('targetDocumentEntity');
      if (!isNonEmptyString(node?.ledgerEffectSummary)) missingFields.push('ledgerEffectSummary');
      if (missingFields.length > 0) {
        violations.push(
          makeViolation(
            'B0-1-PIVOTAL-NODES',
            nodePath,
            `Pivotal node is missing required fields: ${missingFields.join(', ')}.`,
            `Populate ${missingFields.join(', ')} on ${nodePath}.`
          )
        );
      } else {
        const target = entityMap.get(node.targetDocumentEntity);
        if (!target || target.entityKind !== 'document') {
          violations.push(
            makeViolation(
              'B0-1-NODE-UNMAPPED',
              `${nodePath}.targetDocumentEntity`,
              `Pivotal node "${node.nodeId}" target "${node.targetDocumentEntity}" is not mapped to a document entity in ${bpPath}.`,
              `Add entity "${node.targetDocumentEntity}" with entityKind: "document" to ${bpPath}#entities[] or update targetDocumentEntity.`
            )
          );
        }
      }
    });
  }

  const policies = eventStorm.policies;
  if (!Array.isArray(policies) || policies.length === 0) {
    violations.push(
      makeViolation(
        'B0-1-POLICIES',
        `${esPath}#policies`,
        'event-storm policies[] must be a non-empty array.',
        'Define at least one policy with wheneverEvent, triggerCommand, and downstreamEntity.'
      )
    );
  } else {
    policies.forEach((policy, idx) => {
      const pPath = `${esPath}#policies[${idx}]`;
      const missingFields = [];
      if (!isNonEmptyString(policy?.wheneverEvent)) missingFields.push('wheneverEvent');
      if (!isNonEmptyString(policy?.triggerCommand)) missingFields.push('triggerCommand');
      if (!isNonEmptyString(policy?.downstreamEntity)) missingFields.push('downstreamEntity');
      if (missingFields.length > 0) {
        violations.push(
          makeViolation(
            'B0-1-POLICIES',
            pPath,
            `Policy is missing required fields: ${missingFields.join(', ')}.`,
            `Populate ${missingFields.join(', ')} on ${pPath}.`
          )
        );
      }
    });
  }

  if (!Array.isArray(eventStorm.readModels) || eventStorm.readModels.length === 0) {
    violations.push(
      makeViolation(
        'B0-1-READ-MODELS',
        `${esPath}#readModels`,
        'event-storm readModels[] must be a non-empty array.',
        'Add at least one read model documenting the query projection derived from pivotal events.'
      )
    );
  }

  if (!Array.isArray(eventStorm.hotSpots) || eventStorm.hotSpots.length === 0) {
    violations.push(
      makeViolation(
        'B0-1-HOT-SPOTS',
        `${esPath}#hotSpots`,
        'event-storm hotSpots[] must be a non-empty array.',
        'Document at least one domain risk, bottleneck, or ambiguity in hotSpots[].'
      )
    );
  }

  const checklist = eventStorm.gateChecklist;
  if (!Array.isArray(checklist) || checklist.length === 0) {
    violations.push(
      makeViolation(
        'B0-1-CHECKLIST',
        `${esPath}#gateChecklist`,
        'event-storm gateChecklist[] must be a non-empty array.',
        'Add gateChecklist items with { id, rule, evidencePath, verified: true }.'
      )
    );
  } else {
    checklist.forEach((item, idx) => {
      const cPath = `${esPath}#gateChecklist[${idx}]`;
      const missingFields = [];
      if (!isNonEmptyString(item?.id)) missingFields.push('id');
      if (!isNonEmptyString(item?.rule)) missingFields.push('rule');
      if (!isNonEmptyString(item?.evidencePath)) missingFields.push('evidencePath');
      if (missingFields.length > 0 || item?.verified !== true) {
        violations.push(
          makeViolation(
            'B0-1-CHECKLIST',
            cPath,
            missingFields.length > 0
              ? `Checklist item is missing required fields: ${missingFields.join(', ')}.`
              : `Checklist item "${item.id}" has verified=${String(item?.verified)} (default-FAIL contract).`,
            `Verify rule "${item?.id || idx}" with evidencePath and set verified: true in ${cPath}.`
          )
        );
      }
    });
  }
}

function validateEntities(blueprint, bpPath, entityMap, violations) {
  const entities = Array.isArray(blueprint.entities) ? blueprint.entities : [];
  const stateMachines = Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : [];
  const needLedger = requiresLedger(blueprint);
  const isV20 = blueprint?.schemaVersion === '2.0.0' || !blueprint?.schemaVersion;
  const counts = { master: 0, document: 0, ledger: 0, reference: 0, record: 0, event: 0 };

  entities.forEach((entity, idx) => {
    const ePath = `${bpPath}#entities[${idx}](${entity?.id || 'unknown'})`;
    const kind = entity?.entityKind;
    if (!VALID_ENTITY_KINDS.has(kind)) {
      violations.push(
        makeViolation(
          'B0-2-ENTITY-KIND',
          `${ePath}.entityKind`,
          `Entity "${entity?.id || idx}" has invalid entityKind "${String(kind)}".`,
          'Set entityKind to one of: "master", "document", "ledger", "reference", "record", or "event".'
        )
      );
      return;
    }

    counts[kind] += 1;

    if (kind === 'master' || kind === 'document') {
      const fields = Array.isArray(entity.fields) ? entity.fields : [];
      const hasSubTables = Array.isArray(entity.subTables) && entity.subTables.length > 0;
      fields.forEach((field, fIdx) => {
        const name = extractFieldName(field);
        if (isNestedObjectArrayField(field) && !hasSubTables) {
          violations.push(
            makeViolation(
              'B0-2-ANTI-FLATTENING',
              `${ePath}.fields[${fIdx}](${name})`,
              `Entity "${entity.id}" embeds nested array<object> field "${name}" without declaring subTables[].`,
              `Extract "${name}" into its own standalone entity or declare it structurally in subTables[].`
            )
          );
        }
      });
    }

    if (kind === 'master') {
      const linkedSms = stateMachines.filter(
        (sm) => sm && (sm.entity === entity.id || sm.entityId === entity.id)
      );
      linkedSms.forEach((sm) => {
        if (isApprovalStateMachine(sm)) {
          violations.push(
            makeViolation(
              'B0-2-MASTER-APPROVAL',
              `${bpPath}#stateMachines(${entity.id})`,
              `Master entity "${entity.id}" must not have a multi-step approval state machine.`,
              `Keep master "${entity.id}" to simple active/inactive lifecycle or move approval flow to a document entity.`
            )
          );
        }
      });
    }

    if (kind === 'document') {
      const lifecycle = entity.docLifecycle;
      if (
        !lifecycle ||
        typeof lifecycle !== 'object' ||
        !isNonEmptyString(lifecycle.draftState) ||
        !isNonEmptyString(lifecycle.submittedState) ||
        !isNonEmptyString(lifecycle.cancelledState) ||
        lifecycle.amendable !== true ||
        !Array.isArray(lifecycle.lockedFieldsOnSubmit)
      ) {
        violations.push(
          makeViolation(
            'B0-2-DOC-LIFECYCLE',
            `${ePath}.docLifecycle`,
            `Document entity "${entity.id}" is missing a valid docLifecycle contract.`,
            'Declare docLifecycle with { draftState, submittedState, cancelledState, amendable: true, lockedFieldsOnSubmit: string[] }.'
          )
        );
      } else {
        const lockedSet = new Set(lifecycle.lockedFieldsOnSubmit.map((f) => String(f)));
        const fields = Array.isArray(entity.fields) ? entity.fields : [];
        fields.forEach((field) => {
          const name = extractFieldName(field);
          const markedImmutable = field && typeof field === 'object' && field.immutableOnSubmit === true;
          const isLegacyCritical = isV20 && needLedger && name && CRITICAL_LOCK_FIELD_RE.test(name);
          if (name && (markedImmutable || isLegacyCritical) && !lockedSet.has(name)) {
            violations.push(
              makeViolation(
                'B0-2-LOCKED-FIELDS',
                `${ePath}.docLifecycle.lockedFieldsOnSubmit`,
                `Critical field "${name}" on document "${entity.id}" is not locked on submit.`,
                `Add "${name}" to ${entity.id}.docLifecycle.lockedFieldsOnSubmit.`
              )
            );
          }
        });
      }

      if (typeof entity.hasLineItems !== 'boolean') {
        violations.push(
          makeViolation(
            'B0-2-DOC-LINE-ITEMS',
            `${ePath}.hasLineItems`,
            `Document entity "${entity.id}" must declare boolean hasLineItems.`,
            'Set hasLineItems to true or false explicitly.'
          )
        );
      }

      const postings = entity.ledgerPostings;
      if (needLedger) {
        if (!Array.isArray(postings)) {
          violations.push(
            makeViolation(
              'B0-2-LEDGER-POSTING',
              `${ePath}.ledgerPostings`,
              `Document entity "${entity.id}" must declare ledgerPostings[].`,
              'Add ledgerPostings array with { targetLedger, effect, rule } entries.'
            )
          );
        } else {
          postings.forEach((posting, pIdx) => {
            const pPath = `${ePath}.ledgerPostings[${pIdx}]`;
            if (!VALID_LEDGER_EFFECTS.has(posting?.effect) || !isNonEmptyString(posting?.rule)) {
              violations.push(
                makeViolation(
                  'B0-2-LEDGER-POSTING',
                  pPath,
                  `Ledger posting on "${entity.id}" has invalid effect "${String(posting?.effect)}" or empty rule.`,
                  'Use effect in "none" | "increase" | "decrease" | "reconcile_diff" and provide a non-empty rule.'
                )
              );
            } else if (posting.effect !== 'none') {
              const ledgerEntity = entityMap.get(posting.targetLedger);
              if (!ledgerEntity || ledgerEntity.entityKind !== 'ledger') {
                violations.push(
                  makeViolation(
                    'B0-2-LEDGER-POSTING',
                    `${pPath}.targetLedger`,
                    `Posting targetLedger "${String(posting.targetLedger)}" does not reference a ledger entity.`,
                    `Declare "${String(posting.targetLedger)}" with entityKind: "ledger" in entities[].`
                  )
                );
              }
            }
          });
        }
      }

      if (Array.isArray(entity.botpConversions)) {
        entity.botpConversions.forEach((conv, cIdx) => {
          const cPath = `${ePath}.botpConversions[${cIdx}]`;
          const missing = [];
          if (!isNonEmptyString(conv?.sourceDocument)) missing.push('sourceDocument');
          if (!isNonEmptyString(conv?.controlField)) missing.push('controlField');
          if (!isNonEmptyString(conv?.writebackMode)) missing.push('writebackMode');
          if (!isNonEmptyString(conv?.excessPolicy)) missing.push('excessPolicy');
          if (missing.length > 0) {
            violations.push(
              makeViolation(
                'B0-2-BOTP-SOURCE',
                cPath,
                `BOTP conversion is missing fields: ${missing.join(', ')}.`,
                `Populate ${missing.join(', ')} on ${cPath}.`
              )
            );
          } else {
            const source = entityMap.get(conv.sourceDocument);
            if (!source || source.entityKind !== 'document') {
              violations.push(
                makeViolation(
                  'B0-2-BOTP-SOURCE',
                  `${cPath}.sourceDocument`,
                  `BOTP sourceDocument "${conv.sourceDocument}" does not exist as a document entity.`,
                  `Reference an existing entity with entityKind: "document" in ${cPath}.sourceDocument.`
                )
              );
            }
          }
        });
      }
    }

    if (kind === 'ledger') {
      if (entity.immutable !== true || entity.writeMode !== 'append_only') {
        violations.push(
          makeViolation(
            'B0-2-LEDGER-IMMUTABLE',
            ePath,
            `Ledger entity "${entity.id}" must set immutable: true and writeMode: "append_only".`,
            `Set immutable: true and writeMode: "append_only" on ledger entity "${entity.id}".`
          )
        );
      }
    }
  });

  if (counts.master < 1 || counts.document < 1 || (needLedger && counts.ledger < 1)) {
    violations.push(
      makeViolation(
        'B0-2-LAYER-COVERAGE',
        `${bpPath}#entities`,
        `Blueprint layer counts invalid (master=${counts.master}, document=${counts.document}, ledger=${counts.ledger}, requiresLedger=${needLedger}).`,
        needLedger
          ? 'Ensure entities[] includes at least 1 master, 1 document, and 1 ledger entity.'
          : 'Ensure entities[] includes at least 1 master and 1 document entity.'
      )
    );
  }
}

export function validateFormArchetypeEscalation(blueprint, bpPath, violations) {
  const entities = Array.isArray(blueprint?.entities) ? blueprint.entities : [];
  const pcBindings = Array.isArray(blueprint?.pcBindings) ? blueprint.pcBindings : [];

  entities.forEach((entity, idx) => {
    if (!entity || typeof entity !== 'object') {
      return;
    }
    const ePath = `${bpPath}#entities[${idx}](${entity.id || 'unknown'})`;
    const topology = typeof entity.topology === 'string' ? entity.topology : '';
    const subTables = Array.isArray(entity.subTables) ? entity.subTables : [];
    const attachments = Array.isArray(entity.attachments) ? entity.attachments : [];
    const fields = Array.isArray(entity.fields) ? entity.fields : [];

    if (SUBTABLE_REQUIRED_TOPOLOGIES.has(topology) && subTables.length === 0) {
      violations.push(
        makeViolation(
          'B0-5-SUBTABLE-SCHEMA',
          `${ePath}.subTables`,
          `Entity "${entity.id}" has topology "${topology}" and must declare non-empty subTables[].`,
          `Add at least one sub-table descriptor to ${entity.id}.subTables[].`
        )
      );
    }

    if (topology === 'effective-dated' && !VALID_TEMPORAL_MODES.has(entity.temporalMode)) {
      violations.push(
        makeViolation(
          'B0-5-TEMPORAL-MODE',
          `${ePath}.temporalMode`,
          `Entity "${entity.id}" has topology "effective-dated" and must declare a valid temporalMode.`,
          'Set temporalMode to one of: "none", "snapshot", "effective-dated", or "versioned".'
        )
      );
    }

    const mustEscalate =
      COMPLEX_TOPOLOGIES.has(topology) ||
      subTables.length >= 1 ||
      attachments.length >= 1 ||
      fields.length > 8;

    if (!mustEscalate) {
      return;
    }

    const linkedBindings = pcBindings.filter((binding) => {
      if (!binding || typeof binding !== 'object') {
        return false;
      }
      if (binding.primaryEntity === entity.id) {
        return true;
      }
      return Array.isArray(binding.entities) && binding.entities.includes(entity.id);
    });

    const isDrawerOnly = (binding) => {
      const cap = String(binding.templateCapability || '');
      const arch = String(binding.archetype || '');
      const mode = String(binding.formMode || binding.editMode || '');
      const floorplan = String(binding.floorplan || '');
      if (DRAWER_MODAL_RE.test(cap) || DRAWER_MODAL_RE.test(arch) || DRAWER_MODAL_RE.test(mode)) {
        return true;
      }
      if (floorplan === 'drawer' || floorplan === 'modal') {
        return true;
      }
      return false;
    };

    linkedBindings.forEach((binding) => {
      if (isDrawerOnly(binding)) {
        violations.push(
          makeViolation(
            'B0-5-DRAWER-BAN',
            `${bpPath}#pcBindings(${binding.title || binding.moduleName || binding.route || entity.id})`,
            `Complex entity "${entity.id}" (topology=${topology || 'default'}, subTables=${subTables.length}, attachments=${attachments.length}, fields=${fields.length}) cannot bind to a drawer/modal-only shell.`,
            'Escalate to a full-page ObjectPage/Form archetype outside Drawer/Modal/Sheet/Dialog.'
          )
        );
      }
    });
  });
}

function validatePcBindings(blueprint, bpPath, entityMap, violations) {
  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  const docListReports = new Map();

  pcBindings.forEach((binding, idx) => {
    const bPath = `${bpPath}#pcBindings[${idx}](${binding?.title || binding?.moduleName || binding?.route || 'unknown'})`;
    const floorplan = binding?.floorplan;
    const primaryEntity = binding?.primaryEntity;
    const mutationScope = binding?.mutationScope;
    const labels = [];
    if (isNonEmptyString(binding?.title)) {
      labels.push({ field: 'title', value: binding.title.trim() });
    }
    if (isNonEmptyString(binding?.moduleName)) {
      labels.push({ field: 'moduleName', value: binding.moduleName.trim() });
    }

    if (!VALID_FLOORPLANS.has(floorplan)) {
      violations.push(
        makeViolation(
          'B0-3-FLOORPLAN',
          `${bPath}.floorplan`,
          `PC binding has invalid floorplan "${String(floorplan)}".`,
          'Set floorplan to one of: overview, list_report, worklist, object_page, analytical_list, read_only_ledger.'
        )
      );
    }

    if (!VALID_MUTATION_SCOPES.has(mutationScope)) {
      violations.push(
        makeViolation(
          'B0-3-MUTATION-SCOPE',
          `${bPath}.mutationScope`,
          `PC binding has invalid mutationScope "${String(mutationScope)}".`,
          'Set mutationScope to one of: none, create_only, manage_document, approve_only.'
        )
      );
    }

    if (primaryEntity === '*') {
      if (floorplan !== 'overview' && floorplan !== 'worklist') {
        violations.push(
          makeViolation(
            'B0-3-PRIMARY-ENTITY',
            `${bPath}.primaryEntity`,
            `Wildcard primaryEntity "*" is only allowed on overview or worklist, not "${String(floorplan)}".`,
            'Assign a specific entity ID or change floorplan to "overview" or "worklist".'
          )
        );
      }
    } else if (!entityMap.has(primaryEntity)) {
      violations.push(
        makeViolation(
          'B0-3-PRIMARY-ENTITY',
          `${bPath}.primaryEntity`,
          `PC binding primaryEntity "${String(primaryEntity)}" does not match any entity ID.`,
          'Update primaryEntity to an existing ID from blueprint entities[].'
        )
      );
    }

    if (labels.length === 0) {
      violations.push(
        makeViolation(
          'B0-3-COMPOUND-TITLE',
          bPath,
          'PC binding is missing both title and moduleName.',
          'Provide a non-empty atomic title or moduleName free of 与, 及, 和, 、, /, &.'
        )
      );
    } else {
      for (const label of labels) {
        if (hasConjunction(label.value)) {
          violations.push(
            makeViolation(
              'B0-3-COMPOUND-TITLE',
              `${bPath}.${label.field}`,
              `Compound non-SRP PC menu ${label.field} detected: "${label.value}".`,
              'Split into separate single-responsibility PC menus with atomic titles free of 与, 及, 和, 、, /, &.'
            )
          );
        }
      }
    }

    if ((floorplan === 'list_report' || floorplan === 'document') && Array.isArray(binding?.entities)) {
      const primaryEnt = entityMap.get(primaryEntity);
      const allowedBotpSourceIds = new Set(
        Array.isArray(primaryEnt?.botpConversions)
          ? primaryEnt.botpConversions
              .map((c) => c?.fromEntity || c?.sourceDocument || c?.sourceEntity)
              .filter(isNonEmptyString)
          : []
      );
      const unrelatedDocEntities = binding.entities.filter((item) => {
        const ent = typeof item === 'string' ? entityMap.get(item) : item;
        const isDoc = ent && typeof ent === 'object' && (ent.entityKind === 'document' || ent.layer === 'document');
        if (!isDoc) {
          return false;
        }
        const itemId = typeof item === 'string' ? item : item?.id || item?.entity || item?.name;
        return itemId !== primaryEntity && !allowedBotpSourceIds.has(itemId);
      });
      if (unrelatedDocEntities.length > 0) {
        const names = unrelatedDocEntities
          .map((item) => (typeof item === 'string' ? item : item.id || item.name || item.entity || 'unknown'))
          .join(', ');
        violations.push(
          makeViolation(
            'B0-3-MULTI-DOC-BINDING',
            `${bPath}.entities`,
            `PC binding merges unrelated document-layer entities alongside "${String(primaryEntity)}": ${names}.`,
            'Split each unrelated document entity into its own dedicated PC list_report or document binding.'
          )
        );
      }
    }

    const entity = entityMap.get(primaryEntity);
    if (entity && entity.entityKind === 'ledger') {
      if (floorplan !== 'read_only_ledger' || mutationScope !== 'none') {
        violations.push(
          makeViolation(
            'B0-3-LEDGER-WRITE',
            bPath,
            `Ledger PC binding for "${primaryEntity}" must be read_only_ledger with mutationScope: "none".`,
            `Change floorplan to "read_only_ledger" and mutationScope to "none" on ${bPath}.`
          )
        );
      }
    }

    if (mutationScope === 'approve_only' && floorplan !== 'worklist') {
      violations.push(
        makeViolation(
          'B0-3-APPROVAL-ISOLATION',
          bPath,
          `mutationScope "approve_only" is forbidden on floorplan "${String(floorplan)}".`,
          'Move approval actions into a dedicated "worklist" binding instead of mixing into CRUD views.'
        )
      );
    }

    if (floorplan === 'list_report' && entity && entity.entityKind === 'document') {
      if (!docListReports.has(primaryEntity)) {
        docListReports.set(primaryEntity, []);
      }
      docListReports.get(primaryEntity).push(binding);
    }
  });

  for (const entity of entityMap.values()) {
    if (entity.entityKind === 'document') {
      const bindings = docListReports.get(entity.id) || [];
      if (bindings.length === 0) {
        violations.push(
          makeViolation(
            'B0-3-DOC-MENU',
            `${bpPath}#pcBindings(${entity.id})`,
            `Document entity "${entity.id}" lacks a dedicated PC list_report binding.`,
            `Add a pcBindings entry with floorplan: "list_report" and primaryEntity: "${entity.id}".`
          )
        );
      }
    }
  }
}

function validateMobileIa(blueprint, bpPath, entityMap, violations) {
  const bottomTabs = blueprint.mobileBottomTabs;
  const bottomTabRoutes = new Set();

  if (!Array.isArray(bottomTabs) || bottomTabs.length < 2 || bottomTabs.length > 5) {
    violations.push(
      makeViolation(
        'B0-4-BOTTOM-TABS',
        `${bpPath}#mobileBottomTabs`,
        'mobileBottomTabs[] must contain between 2 and 5 tabs.',
        'Define 2 to 5 bottom tabs with { id, label, route }.'
      )
    );
  } else {
    bottomTabs.forEach((tab, idx) => {
      const tPath = `${bpPath}#mobileBottomTabs[${idx}]`;
      const label = String(tab?.label || '');
      if (
        !isNonEmptyString(tab?.id) ||
        !isNonEmptyString(tab?.route) ||
        !isValidChineseLabel(label) ||
        hasConjunction(label)
      ) {
        violations.push(
          makeViolation(
            'B0-4-BOTTOM-TABS',
            tPath,
            `Invalid bottom tab "${label}": id/route required and label must have display width 2-8 (CJK=1, ASCII=0.5) with zero conjunctions.`,
            'Use a 2-8 display-width label (e.g. 中文 or SOP模板) without conjunctions and populate id and route.'
          )
        );
      }
      if (isNonEmptyString(tab?.route)) {
        bottomTabRoutes.add(tab.route);
      }
    });
  }

  const mobileBindings = Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : [];
  const bindingByRoute = new Map();
  mobileBindings.forEach((mb) => {
    const route = mb?.route || mb?.targetRoute;
    if (isNonEmptyString(route)) {
      bindingByRoute.set(route, mb);
    }
  });

  const tiles = blueprint.mobileWorkbenchTiles;
  if (!Array.isArray(tiles)) {
    violations.push(
      makeViolation(
        'B0-4-TILES-MISSING',
        `${bpPath}#mobileWorkbenchTiles`,
        'Blueprint must declare mobileWorkbenchTiles[] explicitly decoupled from mobileBindings[].',
        'Add mobileWorkbenchTiles[] with { tileId, label, group, roles, dutyType, targetRoute, targetEntity }.'
      )
    );
    return;
  }

  const validRoles = extractValidRoles(blueprint);
  const roleStats = new Map();

  tiles.forEach((tile, idx) => {
    const tPath = `${bpPath}#mobileWorkbenchTiles[${idx}](${tile?.tileId || 'unknown'})`;
    const missing = [];
    if (!isNonEmptyString(tile?.tileId)) missing.push('tileId');
    if (!isNonEmptyString(tile?.label)) missing.push('label');
    if (!isNonEmptyString(tile?.group)) missing.push('group');
    if (!Array.isArray(tile?.roles) || tile.roles.length === 0) missing.push('roles[]');
    if (!VALID_DUTY_TYPES.has(tile?.dutyType)) missing.push('dutyType');
    if (!isNonEmptyString(tile?.targetRoute)) missing.push('targetRoute');
    if (!isNonEmptyString(tile?.targetEntity)) missing.push('targetEntity');

    if (missing.length > 0) {
      violations.push(
        makeViolation(
          'B0-4-TILE-SCHEMA',
          tPath,
          `Mobile tile is missing or invalid fields: ${missing.join(', ')}.`,
          `Populate valid ${missing.join(', ')} on ${tPath}.`
        )
      );
      return;
    }

    if (!isValidChineseLabel(tile.label) || hasForbiddenLabelChar(tile.label)) {
      violations.push(
        makeViolation(
          'B0-4-TILE-LABEL',
          `${tPath}.label`,
          `Mobile tile label "${tile.label}" violates length or punctuation rules.`,
          'Use display width 2-8 (CJK=1, ASCII=0.5, e.g. SOP模板/48h留样) with no conjunctions or Copy Wall punctuation.'
        )
      );
    }

    if (FORBIDDEN_TECHNICAL_GROUPS.has(tile.group)) {
      violations.push(
        makeViolation(
          'B0-4-CAPS',
          `${tPath}.group`,
          `Mobile tile group "${tile.group}" uses a forbidden technical classification.`,
          'Rename group to a business-domain label instead of 事务型/分析型/列表页/表单页.'
        )
      );
    }

    const linkedBinding = bindingByRoute.get(tile.targetRoute);
    if (bottomTabRoutes.has(tile.targetRoute)) {
      violations.push(
        makeViolation(
          'B0-4-FORBIDDEN-TILE-TARGET',
          `${tPath}.targetRoute`,
          `Mobile tile "${tile.tileId}" duplicates bottom-tab route "${tile.targetRoute}".`,
          'Remove bottom-tab routes from mobileWorkbenchTiles[].'
        )
      );
    } else if (linkedBinding && FORBIDDEN_TILE_CAPABILITIES.has(linkedBinding.templateCapability)) {
      violations.push(
        makeViolation(
          'B0-4-FORBIDDEN-TILE-TARGET',
          `${tPath}.targetRoute`,
          `Mobile tile "${tile.tileId}" targets forbidden capability "${linkedBinding.templateCapability}".`,
          'Only expose task-launching pages in workbench tiles, never detail/profile/launcher/notification pages.'
        )
      );
    }

    if (tile.dutyType === 'create_document') {
      if (!linkedBinding || !FORM_CAPABILITIES.has(linkedBinding.templateCapability)) {
        violations.push(
          makeViolation(
            'B0-4-DIRECT-FORM',
            `${tPath}.targetRoute`,
            `create_document tile "${tile.tileId}" targets non-form capability "${linkedBinding?.templateCapability || 'missing'}".`,
            'Route create_document tiles directly to a form capability: basic-entry-form, line-item-subtable-form, step-wizard, or form-master-detail.'
          )
        );
      }
    }

    if (tile.targetEntity !== '*' && !entityMap.has(tile.targetEntity)) {
      violations.push(
        makeViolation(
          'B0-4-TILE-SCHEMA',
          `${tPath}.targetEntity`,
          `Mobile tile targetEntity "${tile.targetEntity}" does not match any entity ID.`,
          'Reference an existing entity ID from blueprint entities[].'
        )
      );
    }

    tile.roles.forEach((role) => {
      if (validRoles.size > 0 && !validRoles.has(role)) {
        violations.push(
          makeViolation(
            'B0-4-CAPS',
            `${tPath}.roles`,
            `Mobile tile "${tile.tileId}" references unknown role "${role}".`,
            `Use a valid role from blueprint roles[]: ${[...validRoles].join(', ')}.`
          )
        );
      }
      if (!roleStats.has(role)) {
        roleStats.set(role, { total: 0, groups: new Map(), routes: new Set() });
      }
      const stat = roleStats.get(role);
      stat.total += 1;
      stat.groups.set(tile.group, (stat.groups.get(tile.group) || 0) + 1);
      if (stat.routes.has(tile.targetRoute)) {
        violations.push(
          makeViolation(
            'B0-4-CAPS',
            `${tPath}.targetRoute`,
            `Duplicate targetRoute "${tile.targetRoute}" for role "${role}".`,
            'Ensure each role sees at most one tile per targetRoute.'
          )
        );
      }
      stat.routes.add(tile.targetRoute);
    });
  });

  for (const [role, stat] of roleStats.entries()) {
    if (stat.total > 25) {
      violations.push(
        makeViolation(
          'B0-4-CAPS',
          `${bpPath}#mobileWorkbenchTiles(role:${role})`,
          `Role "${role}" has ${stat.total} tiles (max 25).`,
          'Trim workbench tiles for this role to <= 25 items.'
        )
      );
    }
    for (const [group, count] of stat.groups.entries()) {
      if (count > 7) {
        violations.push(
          makeViolation(
            'B0-4-CAPS',
            `${bpPath}#mobileWorkbenchTiles(role:${role},group:${group})`,
            `Role "${role}" group "${group}" has ${count} tiles (max 7).`,
            'Split the group or trim tiles so every role group has <= 7 items.'
          )
        );
      }
    }
  }
}

function validateIndustryBenchmark(blueprint, industryBenchmark, bpPath, bmPath, entityMap, violations) {
  const pcBindings = Array.isArray(blueprint?.pcBindings) ? blueprint.pcBindings : [];
  for (const entity of entityMap.values()) {
    if (entity.entityKind === 'master') {
      const hasBinding = pcBindings.some(
        (binding) => binding && binding.primaryEntity === entity.id && binding.floorplan === 'list_report'
      );
      if (!hasBinding) {
        violations.push(
          makeViolation(
            'B0-0-MASTER-MENU-ORPHAN',
            `${bpPath}#pcBindings(${entity.id})`,
            `Master entity "${entity.id}" lacks a PC list_report binding with primaryEntity "${entity.id}".`,
            `Add a pcBindings entry with floorplan: "list_report" and primaryEntity: "${entity.id}".`
          )
        );
      }
    }
  }

  if (!industryBenchmark || typeof industryBenchmark !== 'object') {
    violations.push(
      makeViolation(
        'B0-0-BENCHMARK-MISSING',
        bmPath,
        'Companion industry benchmark file is missing or invalid JSON.',
        `Create ${bmPath} with benchmarkSystems[], sixSliceAudit, gapDiffDecisions, and industryRedTeamReview.`
      )
    );
    return;
  }

  if (!Array.isArray(industryBenchmark.benchmarkSystems) || industryBenchmark.benchmarkSystems.length < 2) {
    violations.push(
      makeViolation(
        'B0-0-BENCHMARK-SYSTEMS',
        `${bmPath}#benchmarkSystems`,
        'industryBenchmark.benchmarkSystems must be an array with at least 2 benchmark systems.',
        'Add at least 2 reference systems to benchmarkSystems[].'
      )
    );
  }

  const needLedger = requiresLedger(blueprint);
  const requiredSlices = needLedger
    ? REQUIRED_SIX_SLICES
    : REQUIRED_SIX_SLICES.filter((key) => key !== 'financialAndReconciliationLoop');
  const sixSlice = industryBenchmark.sixSliceAudit;
  if (!sixSlice || typeof sixSlice !== 'object') {
    violations.push(
      makeViolation(
        'B0-0-SIX-SLICE-INCOMPLETE',
        `${bmPath}#sixSliceAudit`,
        'industryBenchmark.sixSliceAudit is missing or not an object.',
        `Populate all required slices: ${requiredSlices.join(', ')}.`
      )
    );
  } else {
    for (const sliceKey of requiredSlices) {
      const slice = sixSlice[sliceKey];
      const sPath = `${bmPath}#sixSliceAudit.${sliceKey}`;
      if (
        !slice ||
        typeof slice !== 'object' ||
        !Array.isArray(slice.standardCapabilities) ||
        slice.standardCapabilities.length === 0 ||
        !Array.isArray(slice.userCovered) ||
        !Array.isArray(slice.gaps)
      ) {
        violations.push(
          makeViolation(
            'B0-0-SIX-SLICE-INCOMPLETE',
            sPath,
            `Slice "${sliceKey}" is missing or invalid (requires non-empty standardCapabilities[], userCovered[], and gaps[]).`,
            `Populate ${sPath} with non-empty standardCapabilities[], array userCovered[], and array gaps[].`
          )
        );
      }
    }
  }

  const p0Items = industryBenchmark.gapDiffDecisions?.p0SkeletonMustAdd;
  if (!Array.isArray(p0Items)) {
    violations.push(
      makeViolation(
        'B0-0-GAP-UNMAPPED',
        `${bmPath}#gapDiffDecisions.p0SkeletonMustAdd`,
        'gapDiffDecisions.p0SkeletonMustAdd must be an array.',
        'Declare gapDiffDecisions.p0SkeletonMustAdd as an array of gap decisions.'
      )
    );
  } else {
    p0Items.forEach((item, idx) => {
      if (item?.status !== 'included') {
        return;
      }
      const gPath = `${bmPath}#gapDiffDecisions.p0SkeletonMustAdd[${idx}]`;
      if (!Array.isArray(item.mappedEntityIds) || item.mappedEntityIds.length === 0) {
        violations.push(
          makeViolation(
            'B0-0-GAP-UNMAPPED',
            `${gPath}.mappedEntityIds`,
            `Included P0 gap decision at index ${idx} must have a non-empty mappedEntityIds[].`,
            `Populate mappedEntityIds[] with valid entity IDs from ${bpPath}#entities[].`
          )
        );
        return;
      }
      item.mappedEntityIds.forEach((eid) => {
        if (!entityMap.has(eid)) {
          violations.push(
            makeViolation(
              'B0-0-GAP-UNMAPPED',
              `${gPath}.mappedEntityIds`,
              `Included P0 gap decision references unknown entity ID "${String(eid)}".`,
              `Add "${String(eid)}" to ${bpPath}#entities[] or update mappedEntityIds[].`
            )
          );
        }
      });
    });
  }

  const redTeam = industryBenchmark.industryRedTeamReview;
  const checks = redTeam?.checklistPassed;
  const requiredRedTeamChecks = needLedger
    ? REQUIRED_REDTEAM_CHECKS
    : REQUIRED_REDTEAM_CHECKS.filter((key) => key !== 'accountingBalance');
  const failedChecks = requiredRedTeamChecks.filter((key) => checks?.[key] !== true);
  if (!isNonEmptyString(redTeam?.persona) || failedChecks.length > 0) {
    const reasons = [];
    if (!isNonEmptyString(redTeam?.persona)) reasons.push('missing non-empty persona');
    if (failedChecks.length > 0) reasons.push(`checklistPassed failed: ${failedChecks.join(', ')}`);
    violations.push(
      makeViolation(
        'B0-0-INDUSTRY-REDTEAM',
        `${bmPath}#industryRedTeamReview`,
        `Industry red-team review incomplete (${reasons.join('; ')}).`,
        `Set non-empty persona and ensure ${requiredRedTeamChecks.join(', ')} are all true.`
      )
    );
  }
}

export function verifyDomainModelingSrp(blueprint, eventStorm, options = {}) {
  const bpPath = options.blueprintPath || `blueprints/${blueprint?.id || 'unknown'}.blueprint.json`;
  const esPath = options.eventStormPath || `blueprints/${blueprint?.id || 'unknown'}.event-storm.json`;
  const bmPath = options.industryBenchmarkPath || `blueprints/${blueprint?.id || 'unknown'}.industry-benchmark.json`;
  const industryBenchmark = options.industryBenchmark ?? null;
  const violations = [];
  const entityMap = new Map();

  for (const entity of Array.isArray(blueprint?.entities) ? blueprint.entities : []) {
    if (entity && isNonEmptyString(entity.id)) {
      entityMap.set(entity.id, entity);
    }
  }

  validateIndustryBenchmark(blueprint, industryBenchmark, bpPath, bmPath, entityMap, violations);
  validateEventStorm(blueprint, eventStorm, bpPath, esPath, entityMap, violations);
  validateEntities(blueprint, bpPath, entityMap, violations);
  validateFormArchetypeEscalation(blueprint, bpPath, violations);
  validatePcBindings(blueprint, bpPath, entityMap, violations);
  validateMobileIa(blueprint, bpPath, entityMap, violations);

  return {
    ok: violations.length === 0,
    violations
  };
}

function createCleanFixture() {
  const blueprint = {
    id: 'inventory-demo',
    roles: ['clerk', 'manager'],
    entities: [
      {
        id: 'item_master',
        entityKind: 'master',
        fields: [
          { name: 'code', type: 'string' },
          { name: 'name', type: 'string' }
        ]
      },
      {
        id: 'stock_issue',
        entityKind: 'document',
        hasLineItems: true,
        fields: [
          { name: 'docNo', type: 'string' },
          { name: 'qty', type: 'number' },
          { name: 'warehouse', type: 'string' },
          { name: 'postingDate', type: 'date' }
        ],
        docLifecycle: {
          draftState: 'draft',
          submittedState: 'submitted',
          cancelledState: 'cancelled',
          amendable: true,
          lockedFieldsOnSubmit: ['qty', 'warehouse', 'postingDate']
        },
        ledgerPostings: [
          {
            targetLedger: 'stock_ledger',
            effect: 'decrease',
            rule: 'Deduct issued qty from warehouse balance on submit'
          }
        ],
        botpConversions: [
          {
            sourceDocument: 'stock_issue',
            controlField: 'qty',
            writebackMode: 'cumulative',
            excessPolicy: 'block'
          }
        ]
      },
      {
        id: 'stock_ledger',
        entityKind: 'ledger',
        immutable: true,
        writeMode: 'append_only',
        fields: [
          { name: 'postingDate', type: 'date' },
          { name: 'qtyDelta', type: 'number' }
        ]
      }
    ],
    stateMachines: [
      {
        entity: 'item_master',
        states: ['active', 'inactive'],
        transitions: [{ from: 'active', to: 'inactive', action: 'deactivate' }]
      }
    ],
    pcBindings: [
      {
        title: '运营总览',
        route: '/pc/overview',
        floorplan: 'overview',
        primaryEntity: '*',
        mutationScope: 'none'
      },
      {
        title: '物料档案',
        route: '/pc/item-master',
        floorplan: 'list_report',
        primaryEntity: 'item_master',
        mutationScope: 'manage_document'
      },
      {
        title: '领用单管理',
        route: '/pc/stock-issue',
        floorplan: 'list_report',
        primaryEntity: 'stock_issue',
        mutationScope: 'manage_document'
      },
      {
        title: '审批待办',
        route: '/pc/approvals',
        floorplan: 'worklist',
        primaryEntity: '*',
        mutationScope: 'approve_only'
      },
      {
        title: '库存流水',
        route: '/pc/stock-ledger',
        floorplan: 'read_only_ledger',
        primaryEntity: 'stock_ledger',
        mutationScope: 'none'
      }
    ],
    mobileBottomTabs: [
      { id: 'home', label: '工作台', route: '/m/workbench' },
      { id: 'todo', label: '待办', route: '/m/todo' },
      { id: 'mine', label: '我的', route: '/m/profile' }
    ],
    mobileBindings: [
      { route: '/m/issue/create', templateCapability: 'line-item-subtable-form' },
      { route: '/m/issue/list', templateCapability: 'list-view' },
      { route: '/m/issue/detail', templateCapability: 'document-flow-detail' },
      { route: '/m/approvals', templateCapability: 'approval-queue' },
      { route: '/m/ledger', templateCapability: 'ledger-query' }
    ],
    mobileWorkbenchTiles: [
      {
        tileId: 'tile_issue_create',
        label: '发起领用',
        group: '出入库',
        roles: ['clerk'],
        dutyType: 'create_document',
        targetRoute: '/m/issue/create',
        targetEntity: 'stock_issue'
      },
      {
        tileId: 'tile_approve',
        label: '单据审批',
        group: '协同审批',
        roles: ['manager'],
        dutyType: 'approve',
        targetRoute: '/m/approvals',
        targetEntity: 'stock_issue'
      },
      {
        tileId: 'tile_ledger',
        label: '库存流水',
        group: '账簿查询',
        roles: ['clerk', 'manager'],
        dutyType: 'query_insight',
        targetRoute: '/m/ledger',
        targetEntity: 'stock_ledger'
      }
    ]
  };

  const eventStorm = {
    pivotalNodes: [
      {
        nodeId: 'node_issue',
        domainEvent: 'StockIssued',
        command: 'SubmitStockIssue',
        actorRoles: ['clerk'],
        targetDocumentEntity: 'stock_issue',
        ledgerEffectSummary: 'Decreases stock_ledger balance'
      }
    ],
    policies: [
      {
        wheneverEvent: 'StockIssued',
        triggerCommand: 'PostStockLedger',
        downstreamEntity: 'stock_ledger'
      }
    ],
    readModels: [{ id: 'rm_stock_balance', name: '实时库存余额' }],
    hotSpots: [{ id: 'hs_neg_stock', note: 'Prevent negative warehouse stock on concurrent submit' }],
    gateChecklist: [
      {
        id: 'GC-01',
        rule: 'All pivotal events map 1-to-1 to document entities',
        evidencePath: 'blueprints/inventory-demo.event-storm.json#pivotalNodes',
        verified: true
      }
    ]
  };

  const industryBenchmark = {
    benchmarkSystems: ['SAP S/4HANA MM', 'Kingdee Cloud Galaxy'],
    sixSliceAudit: {
      forwardChain: {
        standardCapabilities: ['stock_issue_posting'],
        userCovered: ['stock_issue_posting'],
        gaps: []
      },
      reverseAndExceptionChain: {
        standardCapabilities: ['stock_issue_cancel'],
        userCovered: ['stock_issue_cancel'],
        gaps: ['partial_return_reversal']
      },
      financialAndReconciliationLoop: {
        standardCapabilities: ['append_only_stock_ledger'],
        userCovered: ['append_only_stock_ledger'],
        gaps: []
      },
      coreDimensionsAndStateMachines: {
        standardCapabilities: ['doc_lifecycle_locking'],
        userCovered: ['doc_lifecycle_locking'],
        gaps: []
      },
      riskControlAndInternalFlow: {
        standardCapabilities: ['approval_worklist_isolation'],
        userCovered: ['approval_worklist_isolation'],
        gaps: []
      },
      masterDataAndGovernance: {
        standardCapabilities: ['item_master_catalog'],
        userCovered: ['item_master_catalog'],
        gaps: []
      }
    },
    gapDiffDecisions: {
      p0SkeletonMustAdd: [
        {
          id: 'GAP-01',
          summary: 'Track item master catalog in dedicated PC menu',
          status: 'included',
          mappedEntityIds: ['item_master']
        }
      ]
    },
    industryRedTeamReview: {
      persona: 'ERP Principal Architect',
      checklistPassed: {
        reverseDeadEnds: true,
        accountingBalance: true,
        exceptionHandling: true,
        masterDataCoverage: true
      }
    }
  };

  return { blueprint, eventStorm, industryBenchmark };
}

function runSelfTest() {
  const clean = createCleanFixture();
  const cleanResult = verifyDomainModelingSrp(clean.blueprint, clean.eventStorm, {
    industryBenchmark: clean.industryBenchmark
  });
  if (!cleanResult.ok) {
    console.error('SELF-TEST FAILED: clean fixture reported violations:', cleanResult.violations);
    process.exit(1);
  }

  const probes = [
    {
      name: 'Missing Event Storming pivotal node mapping',
      expectedCode: 'B0-1-NODE-UNMAPPED',
      mutate: (bp, es) => {
        es.pivotalNodes[0].targetDocumentEntity = 'nonexistent_doc';
      }
    },
    {
      name: 'Unchecked checklist item',
      expectedCode: 'B0-1-CHECKLIST',
      mutate: (bp, es) => {
        es.gateChecklist[0].verified = false;
      }
    },
    {
      name: 'Unlocked accounting/qty field on submit',
      expectedCode: 'B0-2-LOCKED-FIELDS',
      mutate: (bp) => {
        bp.entities[1].docLifecycle.lockedFieldsOnSubmit = ['warehouse', 'postingDate'];
      }
    },
    {
      name: 'Mutable ledger',
      expectedCode: 'B0-2-LEDGER-IMMUTABLE',
      mutate: (bp) => {
        bp.entities[2].immutable = false;
      }
    },
    {
      name: 'Compound PC menu title',
      expectedCode: 'B0-3-COMPOUND-TITLE',
      mutate: (bp) => {
        bp.pcBindings[2].title = '领用与盘点';
      }
    },
    {
      name: 'Compound PC menu moduleName with title absent',
      expectedCode: 'B0-3-COMPOUND-TITLE',
      mutate: (bp) => {
        delete bp.pcBindings[2].title;
        bp.pcBindings[2].moduleName = '领用与盘点';
      }
    },
    {
      name: 'Multiple document entities merged in one list_report binding',
      expectedCode: 'B0-3-MULTI-DOC-BINDING',
      mutate: (bp) => {
        bp.entities.push({
          id: 'stock_count',
          entityKind: 'document',
          hasLineItems: true,
          fields: [
            { name: 'docNo', type: 'string' },
            { name: 'qty', type: 'number' },
            { name: 'warehouse', type: 'string' },
            { name: 'postingDate', type: 'date' }
          ],
          docLifecycle: {
            draftState: 'draft',
            submittedState: 'submitted',
            cancelledState: 'cancelled',
            amendable: true,
            lockedFieldsOnSubmit: ['qty', 'warehouse', 'postingDate']
          },
          ledgerPostings: [
            {
              targetLedger: 'stock_ledger',
              effect: 'reconcile_diff',
              rule: 'Post stock count variance on submit'
            }
          ]
        });
        bp.pcBindings[2].entities = ['stock_issue', 'stock_count'];
      }
    },
    {
      name: 'Ledger page with write mutation',
      expectedCode: 'B0-3-LEDGER-WRITE',
      mutate: (bp) => {
        bp.pcBindings[4].mutationScope = 'manage_document';
      }
    },
    {
      name: 'Detail/Profile/BottomTab route leaked into mobileWorkbenchTiles',
      expectedCode: 'B0-4-FORBIDDEN-TILE-TARGET',
      mutate: (bp) => {
        bp.mobileWorkbenchTiles.push({
          tileId: 'tile_leak_detail',
          label: '领用详情',
          group: '出入库',
          roles: ['clerk'],
          dutyType: 'query_insight',
          targetRoute: '/m/issue/detail',
          targetEntity: 'stock_issue'
        });
      }
    },
    {
      name: 'create_document tile pointing to list page instead of form',
      expectedCode: 'B0-4-DIRECT-FORM',
      mutate: (bp) => {
        bp.mobileWorkbenchTiles[0].targetRoute = '/m/issue/list';
      }
    },
    {
      name: 'Missing slice in sixSliceAudit',
      expectedCode: 'B0-0-SIX-SLICE-INCOMPLETE',
      mutate: (bp, es, bm) => {
        delete bm.sixSliceAudit.masterDataAndGovernance;
      }
    },
    {
      name: 'Non-existent entity ID in gapDiffDecisions.p0SkeletonMustAdd',
      expectedCode: 'B0-0-GAP-UNMAPPED',
      mutate: (bp, es, bm) => {
        bm.gapDiffDecisions.p0SkeletonMustAdd[0].mappedEntityIds = ['nonexistent_entity'];
      }
    },
    {
      name: 'Master entity with no PC list_report binding',
      expectedCode: 'B0-0-MASTER-MENU-ORPHAN',
      mutate: (bp) => {
        bp.entities.push({
          id: 'orphan_master',
          entityKind: 'master',
          fields: [{ name: 'code', type: 'string' }]
        });
      }
    },
    {
      name: 'Industry red-team checklist reverseDeadEnds set to false',
      expectedCode: 'B0-0-INDUSTRY-REDTEAM',
      mutate: (bp, es, bm) => {
        bm.industryRedTeamReview.checklistPassed.reverseDeadEnds = false;
      }
    },
    {
      name: 'Flattened 1:N entity bound to drawer/modal shell',
      expectedCode: 'B0-5-DRAWER-BAN',
      mutate: (bp) => {
        bp.entities[1].topology = '1:N';
        bp.entities[1].subTables = [{ id: 'lines', targetEntity: 'item_master', foreignKey: 'issueId' }];
        bp.pcBindings[2].templateCapability = 'drawer.edit';
      }
    },
    {
      name: '1:N entity missing subTables[] declaration',
      expectedCode: 'B0-5-SUBTABLE-SCHEMA',
      mutate: (bp) => {
        bp.entities[1].topology = '1:N';
        delete bp.entities[1].subTables;
      }
    },
    {
      name: 'effective-dated entity missing temporalMode',
      expectedCode: 'B0-5-TEMPORAL-MODE',
      mutate: (bp) => {
        bp.entities[0].topology = 'effective-dated';
        delete bp.entities[0].temporalMode;
      }
    }
  ];

  const nonLedgerFx = createCleanFixture();
  nonLedgerFx.blueprint.schemaVersion = '2.1.0';
  nonLedgerFx.blueprint.domain = { requiresLedger: false };
  nonLedgerFx.blueprint.entities = nonLedgerFx.blueprint.entities.filter((e) => e.entityKind !== 'ledger');
  delete nonLedgerFx.blueprint.entities[1].ledgerPostings;
  nonLedgerFx.blueprint.entities[1].topology = '1:N';
  nonLedgerFx.blueprint.entities[1].subTables = [{ id: 'lines', targetEntity: 'item_master', foreignKey: 'issueId' }];
  nonLedgerFx.blueprint.entities.push({ id: 'sop_ref', entityKind: 'reference', fields: [{ name: 'code', type: 'string' }] });
  nonLedgerFx.blueprint.mobileBottomTabs[0].label = 'SOP模板';
  nonLedgerFx.blueprint.mobileWorkbenchTiles[0].label = '48h留样';
  nonLedgerFx.blueprint.pcBindings = nonLedgerFx.blueprint.pcBindings.filter((b) => b.primaryEntity !== 'stock_ledger');
  nonLedgerFx.blueprint.mobileWorkbenchTiles = nonLedgerFx.blueprint.mobileWorkbenchTiles.filter(
    (t) => t.targetEntity !== 'stock_ledger'
  );
  nonLedgerFx.eventStorm.policies = [
    {
      wheneverEvent: 'StockIssued',
      triggerCommand: 'ArchiveSopRef',
      downstreamEntity: 'sop_ref'
    }
  ];
  delete nonLedgerFx.industryBenchmark.sixSliceAudit.financialAndReconciliationLoop;
  delete nonLedgerFx.industryBenchmark.industryRedTeamReview.checklistPassed.accountingBalance;
  const nonLedgerResult = verifyDomainModelingSrp(nonLedgerFx.blueprint, nonLedgerFx.eventStorm, {
    industryBenchmark: nonLedgerFx.industryBenchmark
  });
  if (!nonLedgerResult.ok) {
    console.error('SELF-TEST FAILED (non-ledger v2.1 fixture):', JSON.stringify(nonLedgerResult.violations, null, 2));
    process.exit(1);
  }

  const failures = [];
  for (const probe of probes) {
    const fx = createCleanFixture();
    probe.mutate(fx.blueprint, fx.eventStorm, fx.industryBenchmark);
    const result = verifyDomainModelingSrp(fx.blueprint, fx.eventStorm, {
      industryBenchmark: fx.industryBenchmark
    });
    const matched = result.violations.some((v) => v.code === probe.expectedCode);
    if (!matched) {
      failures.push({
        probe: probe.name,
        expectedCode: probe.expectedCode,
        actualCodes: result.violations.map((v) => v.code)
      });
    }
  }

  if (failures.length > 0) {
    console.error('SELF-TEST FAILED:', JSON.stringify(failures, null, 2));
    process.exit(1);
  }

  console.log(`SELF-TEST PASSED: verify-domain-modeling-srp clean fixture OK and ${probes.length}/${probes.length} negative probes caught`);
  process.exit(0);
}

function getArgValue(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return null;
}

function loadJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function runCli() {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
    return;
  }

  const root = process.cwd();
  const explicitBp = getArgValue('--blueprint');
  const bpFiles = [];

  if (explicitBp) {
    bpFiles.push(path.resolve(root, explicitBp));
  } else {
    const bpDir = path.join(root, 'tests', 'fixtures', 'blueprints');
    if (fs.existsSync(bpDir)) {
      for (const entry of fs.readdirSync(bpDir)) {
        if (entry.endsWith('.blueprint.json')) {
          bpFiles.push(path.join(bpDir, entry));
        }
      }
    }
  }

  if (bpFiles.length === 0) {
    console.log('PASS verify-domain-modeling-srp (0 blueprints found)');
    process.exit(0);
  }

  const allViolations = [];
  for (const bpFile of bpFiles) {
    const bpRel = path.relative(root, bpFile).replace(/\\/g, '/');
    if (!fs.existsSync(bpFile)) {
      allViolations.push(
        makeViolation(
          'B0-0-BLUEPRINT-MISSING',
          bpRel,
          `Blueprint file not found: ${bpRel}.`,
          'Provide a valid path via --blueprint <path>.'
        )
      );
      continue;
    }
    const blueprint = JSON.parse(fs.readFileSync(bpFile, 'utf8'));
    const domainPrefix = path.basename(bpFile, '.blueprint.json');
    const bpId = blueprint.id || domainPrefix;
    const esFile = path.join(path.dirname(bpFile), `${bpId}.event-storm.json`);
    const esRel = path.relative(root, esFile).replace(/\\/g, '/');
    const eventStorm = loadJsonIfExists(esFile);
    const bmFile = path.join(path.dirname(bpFile), `${domainPrefix}.industry-benchmark.json`);
    const bmRel = path.relative(root, bmFile).replace(/\\/g, '/');
    const industryBenchmark = loadJsonIfExists(bmFile);
    const result = verifyDomainModelingSrp(blueprint, eventStorm, {
      blueprintPath: bpRel,
      eventStormPath: esRel,
      industryBenchmark,
      industryBenchmarkPath: bmRel
    });
    allViolations.push(...result.violations);
  }

  if (allViolations.length > 0) {
    for (const v of allViolations) {
      console.error(`[${v.code}] ${v.path} | ${v.message} | Fix: ${v.remediation}`);
    }
    process.exit(1);
  }

  console.log(`PASS verify-domain-modeling-srp (${bpFiles.length} blueprints clean)`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  runCli();
}
