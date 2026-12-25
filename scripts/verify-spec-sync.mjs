import fs from 'node:fs';
import path from 'node:path';

function loadConfig(root) {
  const cfgPath = path.join(root, 'scaffold.config.json');
  if (!fs.existsSync(cfgPath)) {
    return {
      surfaces: { pc: true, h5: true, wallboard: true },
      specsGlob: 'specs/*/spec.md',
      contractPath: 'contracts/dual-end-contract.json'
    };
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    surfaces: { pc: true, h5: true, wallboard: true, ...(parsed.surfaces || {}) },
    specsGlob: parsed.specsGlob || 'specs/*/spec.md',
    contractPath: parsed.contractPath || 'contracts/dual-end-contract.json'
  };
}

function collectSpecFiles(root) {
  const specsDir = path.join(root, 'specs');
  if (!fs.existsSync(specsDir)) {
    return [];
  }
  const files = [];
  for (const entry of fs.readdirSync(specsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const specFile = path.join(specsDir, entry.name, 'spec.md');
    if (fs.existsSync(specFile)) {
      files.push(specFile);
    }
  }
  return files.sort();
}

function extractQaIds(src) {
  const ids = new Set();
  const re = new RegExp("id\\s*:\\s*['\"]([^'\"]+)['\"]", 'g');
  let match = re.exec(src);
  while (match !== null) {
    ids.add(match[1]);
    match = re.exec(src);
  }
  return [...ids];
}

function collectDiskRoutes(baseDir, prefix = '') {
  if (!fs.existsSync(baseDir)) {
    return [];
  }
  const routes = [];
  const entries = fs.readdirSync(baseDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }
    const nextRel = `${prefix}/${entry.name}`;
    const fullDir = path.join(baseDir, entry.name);
    if (fs.existsSync(path.join(fullDir, 'page.tsx'))) {
      routes.push(nextRel);
    }
    routes.push(...collectDiskRoutes(fullDir, nextRel));
  }
  return routes;
}

function parseTraceabilityRows(specMd) {
  const rows = [];
  const lines = specMd.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) {
      continue;
    }
    const cells = trimmed
      .split('|')
      .map((c) => c.trim())
      .filter(Boolean);
    if (cells.length < 4) {
      continue;
    }
    if (cells[0] === 'Spec ID' || cells[0].startsWith('---')) {
      continue;
    }
    const route = cells[2];
    const qaId = cells[cells.length - 1];
    if (route.startsWith('/') && /^[A-Z]+-\d+[A-Z]*$/.test(cells[0])) {
      rows.push([cells[0], cells[1], route, qaId]);
    }
  }
  return rows;
}

export function checkSpecSync({
  specMd,
  contract,
  pcQaSrc = '',
  h5QaSrc = '',
  pcQaHtml = '',
  h5QaHtml = '',
  diskRoutes = [],
  wallboardFixture = null,
  surfaces = { pc: true, h5: true, wallboard: true }
}) {
  const errors = [];
  const rows = parseTraceabilityRows(specMd);

  if (rows.length === 0) {
    errors.push('Spec traceability matrix contains zero spec rows');
  }

  const specRoutes = new Set();
  const specQaIds = new Set();
  const diskRouteSet = new Set(diskRoutes);

  for (const [specId, surface, route, qaId] of rows) {
    const isH5Only = surface.includes('H5') && !surface.includes('PC') && !surface.includes('Wallboard');
    const isWallboardOnly = surface.includes('Wallboard') && !surface.includes('PC');
    if (isH5Only && !surfaces.h5) {
      continue;
    }
    if (isWallboardOnly && !surfaces.wallboard) {
      continue;
    }

    specRoutes.add(route);
    specQaIds.add(qaId);

    const isPcOrWallboard =
      (surface.includes('PC') && surfaces.pc) ||
      (surface.includes('Wallboard') && surfaces.wallboard);
    if (isPcOrWallboard && route !== '/') {
      const hasMenu = contract.menus.some(
        (m) => m.path === route || (Array.isArray(m.subRoutes) && m.subRoutes.includes(route))
      );
      if (!hasMenu) {
        errors.push(`FORWARD MISS: ${specId} route ${route} missing from contract menus`);
      }
      if (!diskRouteSet.has(route)) {
        errors.push(`FORWARD MISS: ${specId} route ${route} missing page.tsx on disk`);
      }
    }

    const inPcQa = surfaces.pc && (pcQaSrc.includes(`'${qaId}'`) || pcQaSrc.includes(`"${qaId}"`));
    const inH5Qa = surfaces.h5 && (h5QaSrc.includes(`'${qaId}'`) || h5QaSrc.includes(`"${qaId}"`));
    if (!inPcQa && !inH5Qa) {
      errors.push(`FORWARD MISS: ${specId} QA check ${qaId} missing from qaStorage.ts`);
    }

    const inPcHtml = surfaces.pc && (pcQaHtml.includes(`"id":"${qaId}"`) || pcQaHtml.includes(`"${qaId}"`));
    const inH5Html = surfaces.h5 && (h5QaHtml.includes(`"id":"${qaId}"`) || h5QaHtml.includes(`"${qaId}"`));
    if (!inPcHtml && !inH5Html) {
      errors.push(`FORWARD MISS: ${specId} QA check ${qaId} missing from public/qa-review.html`);
    }
  }

  for (const menu of contract.menus) {
    if (!specRoutes.has(menu.path)) {
      errors.push(`REVERSE ORPHAN: menu route ${menu.path} in contract is absent from spec.md`);
    }
    if (Array.isArray(menu.subRoutes)) {
      for (const subRoute of menu.subRoutes) {
        if (!specRoutes.has(subRoute)) {
          errors.push(`REVERSE ORPHAN: subRoute ${subRoute} in contract is absent from spec.md`);
        }
      }
    }
  }

  for (const diskRoute of diskRoutes) {
    if (!specRoutes.has(diskRoute)) {
      errors.push(`REVERSE ORPHAN: disk route ${diskRoute} has page.tsx but is absent from spec.md`);
    }
  }

  const qaIds = [
    ...(surfaces.pc ? extractQaIds(pcQaSrc) : []),
    ...(surfaces.h5 ? extractQaIds(h5QaSrc) : [])
  ];
  for (const qaId of qaIds) {
    if (!specQaIds.has(qaId)) {
      errors.push(`REVERSE ORPHAN: QA check ${qaId} in qaStorage.ts is absent from spec.md`);
    }
  }

  if (surfaces.wallboard && wallboardFixture && Array.isArray(contract.organizations) && Array.isArray(contract.users)) {
    const activeOrgs = contract.organizations.filter((o) => o.status === '启用').length;
    const activeUsers = contract.users.filter((u) => u.status === '启用').length;
    if (wallboardFixture.totals['kpi-org-active'] !== activeOrgs) {
      errors.push(`Wallboard fixture kpi-org-active mismatch (${wallboardFixture.totals['kpi-org-active']} vs ${activeOrgs})`);
    }
    if (wallboardFixture.totals['kpi-user-active'] !== activeUsers) {
      errors.push(`Wallboard fixture kpi-user-active mismatch (${wallboardFixture.totals['kpi-user-active']} vs ${activeUsers})`);
    }
  }

  return errors;
}

const REQUIRED_TEMPLATE_HEADINGS = {
  'spec-template.md': [
    '业务域与页面原型归属表',
    '组件与注册表契约表',
    '首屏布局骨架与密度约束',
    '状态流转与重置数据矩阵',
    '双端数据契约字段表',
    '可机检验收标准与门禁映射'
  ],
  'plan-template.md': [
    '并行波次与文件归属',
    '依赖与前置条件校验',
    '左移门禁与验证计划'
  ],
  'tasks-template.md': [
    '可执行任务清单'
  ]
};

const BANNED_PLACEHOLDER_PATTERNS = [
  { label: 'TBD', regex: /\bTBD\b/i },
  { label: 'TODO', regex: /\bTODO\b/i },
  { label: '待定', regex: /待定/ },
  { label: '待补充', regex: /待补充/ },
  { label: 'Lorem ipsum', regex: /\bLorem ipsum\b/i }
];

function hasNonEmptyMarkdownTable(markdown) {
  const lines = markdown.split('\n').map((line) => line.trim());
  for (let i = 0; i < lines.length - 2; i += 1) {
    const header = lines[i];
    const separator = lines[i + 1];
    const dataRow = lines[i + 2];
    const isHeader = header.startsWith('|') && header.endsWith('|');
    const isSeparator = separator.startsWith('|') && /^\|[\s:-]+(?:\|[\s:-]+)+\|?$/.test(separator);
    const isDataRow = dataRow.startsWith('|') && dataRow.split('|').map((c) => c.trim()).filter(Boolean).length >= 2;
    if (isHeader && isSeparator && isDataRow) {
      return true;
    }
  }
  return false;
}

function hasAcceptanceCriteriaSection(markdown) {
  return /^##\s+.*(Acceptance|验收)/im.test(markdown);
}

export function checkSpecQualityLint({ templates = {}, specs = [] }) {
  const errors = [];

  for (const [templateName, headings] of Object.entries(REQUIRED_TEMPLATE_HEADINGS)) {
    const content = templates[templateName];
    if (typeof content !== 'string' || content.trim().length === 0) {
      errors.push(`SPEC LINT: missing template .specify/templates/${templateName}`);
      continue;
    }
    for (const heading of headings) {
      if (!content.includes(heading)) {
        errors.push(`SPEC LINT: template ${templateName} missing mandatory heading "${heading}"`);
      }
    }
  }

  for (const spec of specs) {
    const name = spec.name || 'unknown-spec';
    const content = typeof spec.content === 'string' ? spec.content : '';
    for (const { label, regex } of BANNED_PLACEHOLDER_PATTERNS) {
      if (regex.test(content)) {
        errors.push(`SPEC LINT: ${name} contains banned placeholder "${label}"`);
      }
    }
    if (!hasNonEmptyMarkdownTable(content)) {
      errors.push(`SPEC LINT: ${name} missing non-empty traceability or prototype table`);
    }
    if (!hasAcceptanceCriteriaSection(content)) {
      errors.push(`SPEC LINT: ${name} missing acceptance criteria section`);
    }
  }

  return errors;
}

if (process.argv.includes('--self-test')) {
  const probeForwardMiss = checkSpecSync({
    specMd: '| US-99 | PC Admin | /missing-route | PC-99 |',
    contract: { menus: [], organizations: [], users: [] },
    pcQaSrc: '',
    h5QaSrc: '',
    pcQaHtml: '',
    h5QaHtml: '',
    diskRoutes: [],
    wallboardFixture: { totals: { 'kpi-org-active': 99, 'kpi-user-active': 99 } }
  });

  const probeOrphanRoute = checkSpecSync({
    specMd: '| US-01 | PC Admin | /org | PC-01 |',
    contract: {
      menus: [
        { path: '/org' },
        { path: '/orphan-menu' }
      ],
      organizations: [],
      users: []
    },
    pcQaSrc: "id: 'PC-01'",
    h5QaSrc: '',
    pcQaHtml: '{"id":"PC-01"}',
    h5QaHtml: '',
    diskRoutes: ['/org', '/orphan-disk'],
    wallboardFixture: { totals: { 'kpi-org-active': 0, 'kpi-user-active': 0 } }
  });

  const probeOrphanQa = checkSpecSync({
    specMd: '| US-01 | PC Admin | /org | PC-01 |',
    contract: {
      menus: [{ path: '/org' }],
      organizations: [],
      users: []
    },
    pcQaSrc: "id: 'PC-01', id: 'PC-ORPHAN'",
    h5QaSrc: "id: 'H5-ORPHAN'",
    pcQaHtml: '{"id":"PC-01"}',
    h5QaHtml: '',
    diskRoutes: ['/org'],
    wallboardFixture: { totals: { 'kpi-org-active': 0, 'kpi-user-active': 0 } }
  });

  const probeSubRoutes = checkSpecSync({
    specMd: [
      '| US-01 | PC Admin | /requisitions | PC-01 |',
      '| US-02 | PC Admin | /requisitions/edit | PC-02 |'
    ].join('\n'),
    contract: {
      menus: [
        { path: '/requisitions', subRoutes: ['/requisitions/edit', '/requisitions/orphan-sub'] }
      ],
      organizations: [],
      users: []
    },
    pcQaSrc: "id: 'PC-01', id: 'PC-02'",
    h5QaSrc: '',
    pcQaHtml: '{"id":"PC-01"}{"id":"PC-02"}',
    h5QaHtml: '',
    diskRoutes: ['/requisitions', '/requisitions/edit'],
    wallboardFixture: { totals: { 'kpi-org-active': 0, 'kpi-user-active': 0 } }
  });

  const probeMultiDomain = checkSpecSync({
    specMd: [
      '| CRM-01 | PC | /pc/dashboard | P01 | false | BB-01 |',
      '| H5-01 | H5 | /h5/home | H5-01 |'
    ].join('\n'),
    contract: { menus: [{ path: '/pc/dashboard' }], organizations: [], users: [] },
    pcQaSrc: "id: 'BB-01'",
    h5QaSrc: '',
    pcQaHtml: '{"id":"BB-01"}',
    h5QaHtml: '',
    diskRoutes: ['/pc/dashboard'],
    wallboardFixture: null,
    surfaces: { pc: true, h5: false, wallboard: false }
  });

  const validTemplates = {
    'spec-template.md': REQUIRED_TEMPLATE_HEADINGS['spec-template.md'].map((h) => `## ${h}`).join('\n'),
    'plan-template.md': REQUIRED_TEMPLATE_HEADINGS['plan-template.md'].map((h) => `## ${h}`).join('\n'),
    'tasks-template.md': REQUIRED_TEMPLATE_HEADINGS['tasks-template.md'].map((h) => `## ${h}`).join('\n')
  };

  const probeQualityPass = checkSpecQualityLint({
    templates: validTemplates,
    specs: [
      {
        name: 'specs/demo/spec.md',
        content: [
          '## Spec Traceability Matrix',
          '| Spec ID | Surface | Primary Route | QA Check ID |',
          '| --- | --- | --- | --- |',
          '| US-01 | PC Admin | /org | PC-01 |',
          '## Acceptance Criteria',
          '- Route renders and matches contract.'
        ].join('\n')
      }
    ]
  });

  const probeQualityMissingTemplate = checkSpecQualityLint({
    templates: {
      'spec-template.md': '## 业务域与页面原型归属表',
      'plan-template.md': '',
      'tasks-template.md': '## 可执行任务清单'
    },
    specs: []
  });

  const probeQualityPlaceholderAndEmpty = checkSpecQualityLint({
    templates: validTemplates,
    specs: [
      {
        name: 'specs/bad/spec.md',
        content: [
          'This section is TBD and TODO.',
          '详细规则待定，文案待补充，Lorem ipsum dolor sit amet.'
        ].join('\n')
      }
    ]
  });

  const hasForwardMiss =
    probeForwardMiss.some((e) => e.includes('FORWARD MISS') && e.includes('/missing-route') && e.includes('contract')) &&
    probeForwardMiss.some((e) => e.includes('FORWARD MISS') && e.includes('/missing-route') && e.includes('page.tsx')) &&
    probeForwardMiss.some((e) => e.includes('FORWARD MISS') && e.includes('PC-99') && e.includes('qaStorage.ts')) &&
    probeForwardMiss.some((e) => e.includes('FORWARD MISS') && e.includes('PC-99') && e.includes('qa-review.html'));

  const hasOrphanRoute =
    probeOrphanRoute.some((e) => e.includes('REVERSE ORPHAN') && e.includes('/orphan-menu')) &&
    probeOrphanRoute.some((e) => e.includes('REVERSE ORPHAN') && e.includes('/orphan-disk'));

  const hasOrphanQa =
    probeOrphanQa.some((e) => e.includes('REVERSE ORPHAN') && e.includes('PC-ORPHAN')) &&
    probeOrphanQa.some((e) => e.includes('REVERSE ORPHAN') && e.includes('H5-ORPHAN'));

  const hasSubRouteCheck =
    !probeSubRoutes.some((e) => e.includes('FORWARD MISS') && e.includes('/requisitions/edit')) &&
    !probeSubRoutes.some((e) => e.includes('REVERSE ORPHAN') && e.includes('/requisitions/edit')) &&
    probeSubRoutes.some((e) => e.includes('REVERSE ORPHAN') && e.includes('/requisitions/orphan-sub'));

  const multiDomainClean = probeMultiDomain.length === 0;
  const qualityPassClean = probeQualityPass.length === 0;
  const qualityCatchesMissingTemplate =
    probeQualityMissingTemplate.some((e) => e.includes('plan-template.md')) &&
    probeQualityMissingTemplate.some((e) => e.includes('组件与注册表契约表'));
  const qualityCatchesPlaceholdersAndStructure =
    probeQualityPlaceholderAndEmpty.some((e) => e.includes('TBD')) &&
    probeQualityPlaceholderAndEmpty.some((e) => e.includes('TODO')) &&
    probeQualityPlaceholderAndEmpty.some((e) => e.includes('待定')) &&
    probeQualityPlaceholderAndEmpty.some((e) => e.includes('待补充')) &&
    probeQualityPlaceholderAndEmpty.some((e) => e.includes('Lorem ipsum')) &&
    probeQualityPlaceholderAndEmpty.some((e) => e.includes('traceability or prototype table')) &&
    probeQualityPlaceholderAndEmpty.some((e) => e.includes('acceptance criteria section'));

  if (
    !hasForwardMiss ||
    !hasOrphanRoute ||
    !hasOrphanQa ||
    !hasSubRouteCheck ||
    !multiDomainClean ||
    !qualityPassClean ||
    !qualityCatchesMissingTemplate ||
    !qualityCatchesPlaceholdersAndStructure
  ) {
    console.error('SELF-TEST FAILED: verify-spec-sync missed one or more drift or quality lint probes', {
      hasForwardMiss,
      hasOrphanRoute,
      hasOrphanQa,
      hasSubRouteCheck,
      multiDomainClean,
      qualityPassClean,
      qualityCatchesMissingTemplate,
      qualityCatchesPlaceholdersAndStructure,
      probeForwardMiss,
      probeOrphanRoute,
      probeOrphanQa,
      probeSubRoutes,
      probeMultiDomain,
      probeQualityPass,
      probeQualityMissingTemplate,
      probeQualityPlaceholderAndEmpty
    });
    process.exit(1);
  }
  console.log('SELF-TEST PASSED: verify-spec-sync caught forward miss, reverse orphan route, reverse orphan QA ID, subRoutes drift, multi-domain surface toggling, and spec quality lint probes');
  process.exit(0);
}

const root = process.cwd();
const config = loadConfig(root);
const specFiles = collectSpecFiles(root);
const specEntries = specFiles.map((f) => ({
  name: path.relative(root, f),
  content: fs.readFileSync(f, 'utf8')
}));
const specMd = specEntries.map((entry) => entry.content).join('\n');

const templateDir = path.join(root, '.specify/templates');
const templates = {};
for (const templateName of Object.keys(REQUIRED_TEMPLATE_HEADINGS)) {
  const fullPath = path.join(templateDir, templateName);
  templates[templateName] = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '';
}

const qualityErrors = checkSpecQualityLint({ templates, specs: specEntries });

const diskRoutes = [
  ...(config.surfaces.pc ? collectDiskRoutes(path.join(root, 'apps/pc-admin/src/app/(admin)')) : []),
  ...(config.surfaces.wallboard ? collectDiskRoutes(path.join(root, 'apps/pc-admin/src/app/(wallboard)')) : [])
].sort();

const pcQaPath = path.join(root, 'apps/pc-admin/src/qa/qaStorage.ts');
const h5QaPath = path.join(root, 'apps/h5-mobile/src/qa/qaStorage.ts');
const pcHtmlPath = path.join(root, 'apps/pc-admin/public/qa-review.html');
const h5HtmlPath = path.join(root, 'apps/h5-mobile/public/qa-review.html');
const fixturePath = path.join(root, 'specs/001-core-foundation/wallboard/known-totals.fixture.json');

const syncErrors = checkSpecSync({
  specMd,
  contract: JSON.parse(fs.readFileSync(path.join(root, config.contractPath), 'utf8')),
  pcQaSrc: config.surfaces.pc && fs.existsSync(pcQaPath) ? fs.readFileSync(pcQaPath, 'utf8') : '',
  h5QaSrc: config.surfaces.h5 && fs.existsSync(h5QaPath) ? fs.readFileSync(h5QaPath, 'utf8') : '',
  pcQaHtml: config.surfaces.pc && fs.existsSync(pcHtmlPath) ? fs.readFileSync(pcHtmlPath, 'utf8') : '',
  h5QaHtml: config.surfaces.h5 && fs.existsSync(h5HtmlPath) ? fs.readFileSync(h5HtmlPath, 'utf8') : '',
  diskRoutes,
  wallboardFixture: config.surfaces.wallboard && fs.existsSync(fixturePath)
    ? JSON.parse(fs.readFileSync(fixturePath, 'utf8'))
    : null,
  surfaces: config.surfaces
});

const errors = [...qualityErrors, ...syncErrors];
if (errors.length > 0) {
  errors.forEach((e) => console.error(`SPEC SYNC DRIFT: ${e}`));
  process.exit(1);
}
console.log(`PASS verify-spec-sync (${specFiles.length} spec files aggregated, quality lint passed, contract, disk routes, and enabled QA checklists converged)`);
