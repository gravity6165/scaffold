import fs from 'node:fs';
import path from 'node:path';

const registryPath = path.join(process.cwd(), 'contracts', 'archetype-registry.json');
const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
const input = process.argv.slice(2).join(' ').trim();

if (!input) {
  console.error('Usage: node scripts/select-template.mjs "<requirement description>"');
  process.exit(1);
}

const normalized = input.toLowerCase();

const boostRules = [
  {
    id: 'form-master-detail',
    terms: ['主从', '明细', '子表', '采购单', '入库单', '出库单', '报销单', '开票', '盘点'],
    bonus: 8,
    hint: 'Enforce 1:N cardinality with dedicated full-page /new, /edit, and /detail routes using FormPageShell + EditableSubTable'
  },
  {
    id: 'voucher-verify',
    terms: ['核销', '二维码', '条形码', '扫码', '凭证'],
    bonus: 10,
    hint: 'Render QR code or Barcode SVG for verification; strictly ban plaintext redemption codes or links'
  },
  {
    id: 'list-card-grid',
    terms: ['卡片', '卡片列表', '宫格', '网格'],
    bonus: 6,
    hint: 'Use responsive multi-column business cards with clear status badge and concise summary fields'
  },
  {
    id: 'list-table',
    terms: ['标签筛选', '多选标签', '标签', '批量选择', '多选'],
    bonus: 4,
    hint: 'Provide status pill filters and batch selection actions inside DataTable toolbar'
  },
  {
    id: 'tree-table',
    terms: ['左树右表', '组织树', '树形'],
    bonus: 6,
    hint: 'Use 260px left tree sidebar linked to right DataTable'
  },
  {
    id: 'list-inline-edit',
    terms: ['行内编辑', '单元格编辑', '直接编辑'],
    bonus: 7,
    hint: 'Provide row-level edit toggle with inline validation and save/cancel controls'
  },
  {
    id: 'import-wizard',
    terms: ['导入向导', '批量导入', 'excel导入', 'csv导入'],
    bonus: 7,
    hint: 'Split into upload, field mapping, validation preview, and import result steps'
  },
  {
    id: 'map-site-finder',
    terms: ['地图找点', '地图', '片区', '点位分布', '画圈', '沿线', '空间查点', '地理', '选址'],
    bonus: 10,
    hint: 'Use dual-mode map engine (AMap v2 when key is configured, offline SVG vector fallback otherwise) with cluster-to-marker drill-down and spatial query'
  }
];

function buildSpecHints(archetype, appliedRuleHints) {
  const hints = [
    archetype.bestFor || archetype.containerRule,
    `Container rule: ${archetype.containerRule}`,
    `H5 parity mode: ${archetype.h5ParityMode}`,
    'Declare domain-specific kpiMetrics in spec.md and dual-end-contract.json (ban generic 4-tuple KPIs)'
  ];
  for (const h of appliedRuleHints) {
    if (!hints.includes(h)) {
      hints.push(h);
    }
  }
  return hints;
}

function buildGates(archetypeId) {
  const gates = [
    'verify-no-comments',
    'verify-copy-wall',
    'verify-pc-ui-hygiene (Gates A-G)',
    'verify-menu-srp',
    'verify-domain-model',
    'verify-data-integrity',
    'verify-spec-sync',
    'verify-qa-hud-parity'
  ];
  if (archetypeId === 'form-master-detail') {
    gates.push('Gate B (3-Mode Master-Detail Separation Law)');
  }
  if (archetypeId === 'voucher-verify') {
    gates.push('Gate D (QR/Barcode-Only Voucher Wall)');
  }
  if (['scenario-kanban', 'scenario-gantt', 'calendar-month-day', 'scenario-timeline'].includes(archetypeId)) {
    gates.push('Gate C (Interactive Visualization Law)');
  }
  if (archetypeId.startsWith('dashboard-')) {
    gates.push('Gate E (Spec-Driven Business KPI Wall)');
  }
  gates.push('run-pwcli-proofshot-eval.mjs');
  return gates;
}

let best = null;

for (const arch of registry.archetypes) {
  const keywords = Array.isArray(arch.matchKeywords) ? arch.matchKeywords : [];
  const matchedKeywords = [];
  let score = 0;

  for (const kw of keywords) {
    const kwNorm = kw.toLowerCase();
    if (normalized.includes(kwNorm)) {
      matchedKeywords.push(kw);
      score += Math.max(2, kw.length);
    }
  }

  const ruleHints = [];
  for (const rule of boostRules) {
    if (rule.id === arch.id) {
      for (const term of rule.terms) {
        if (normalized.includes(term.toLowerCase())) {
          score += rule.bonus;
          if (!matchedKeywords.includes(term)) {
            matchedKeywords.push(term);
          }
          if (!ruleHints.includes(rule.hint)) {
            ruleHints.push(rule.hint);
          }
        }
      }
    }
  }

  if (arch.id.toLowerCase().includes(normalized) && normalized.length >= 3) {
    score += 5;
  }

  if (
    !best ||
    score > best.score ||
    (score === best.score && matchedKeywords.length > best.matchedKeywords.length)
  ) {
    best = {
      arch,
      score,
      matchedKeywords,
      ruleHints
    };
  }
}

const fallback = registry.archetypes.find((a) => a.id === 'list-crud') || registry.archetypes[0];
const selected = best && best.score > 0 ? best : { arch: fallback, score: 0, matchedKeywords: [], ruleHints: [] };

const output = {
  recommendedTemplateId: selected.arch.id,
  name: selected.arch.name,
  blueprintRoute: selected.arch.blueprintRoute,
  matchedKeywords: selected.matchedKeywords,
  specHints: buildSpecHints(selected.arch, selected.ruleHints),
  gatesToPass: buildGates(selected.arch.id)
};

console.log(JSON.stringify(output, null, 2));
