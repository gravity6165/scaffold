import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);

function loadTypeScript() {
  for (const spec of ['typescript', './apps/pc-admin/node_modules/typescript', './node_modules/typescript']) {
    try {
      return require(spec);
    } catch {
      continue;
    }
  }
  return null;
}

const ts = loadTypeScript();

const FORBIDDEN_PUNCT_PATTERNS = [
  { name: 'chinese-paren', re: /[（）【】]/ },
  { name: 'middle-dot', re: /·/ },
  { name: 'long-dash', re: /—/ },
  { name: 'sla-wording', re: /\bSLA\b/i }
];

const FORBIDDEN_JARGON_PATTERNS = [
  { name: 'jargon-field', re: /字段/ },
  { name: 'jargon-enum', re: /枚举/ },
  { name: 'jargon-api', re: /接口/ },
  { name: 'jargon-fsm', re: /状态机/ },
  { name: 'jargon-contract', re: /契约/ },
  { name: 'jargon-persist', re: /落盘/ },
  { name: 'jargon-component', re: /组件/ },
  { name: 'jargon-render', re: /渲染/ },
  { name: 'jargon-empower', re: /赋能/ },
  { name: 'jargon-leverage', re: /抓手/ },
  { name: 'jargon-closed-loop', re: /闭环/ },
  { name: 'jargon-deposit', re: /沉淀/ },
  { name: 'jargon-chain', re: /链路/ },
  { name: 'jargon-crud', re: /\bCRUD\b/ },
  { name: 'jargon-demo', re: /\bDemo\b/ }
];

const ALL_RULES = [...FORBIDDEN_PUNCT_PATTERNS, ...FORBIDDEN_JARGON_PATTERNS];

const UI_ATTR_NAMES = new Set([
  'title',
  'label',
  'placeholder',
  'description',
  'subtitle',
  'helperText',
  'emptyText',
  'confirmText',
  'cancelText',
  'header',
  'aria-label',
  'tooltip',
  'message',
  'name'
]);

function checkString(text, line, hits, filePath = '') {
  if (!text || text.trim().length === 0) {
    return;
  }
  const normalizedPath = filePath.replace(/\\/g, '/');
  const sanitized = normalizedPath.endsWith('menus/page.tsx')
    ? text.replace(/路由地址/g, '')
    : text;

  for (const rule of ALL_RULES) {
    if (rule.re.test(sanitized)) {
      hits.push({ line, rule: rule.name, snippet: text.trim().slice(0, 48) });
    }
  }
}

function isInsideTypeOrImport(node) {
  let curr = node.parent;
  while (curr) {
    if (
      ts.isImportDeclaration(curr) ||
      ts.isExportDeclaration(curr) ||
      ts.isTypeAliasDeclaration(curr) ||
      ts.isInterfaceDeclaration(curr) ||
      ts.isLiteralTypeNode(curr) ||
      ts.isTypeReferenceNode(curr) ||
      ts.isModuleDeclaration(curr)
    ) {
      return true;
    }
    curr = curr.parent;
  }
  return false;
}

function extractUiStringsFromAst(text, filePath = 'probe.tsx') {
  const isTsx = filePath.endsWith('.tsx') || filePath.endsWith('.jsx');
  const sf = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    isTsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const extracted = [];

  function record(node, value) {
    const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    extracted.push({ line: pos.line + 1, value });
  }

  function visit(node) {
    if (
      ts.isImportDeclaration(node) ||
      ts.isTypeAliasDeclaration(node) ||
      ts.isInterfaceDeclaration(node)
    ) {
      return;
    }

    if (ts.isJsxText(node)) {
      const value = node.text.trim();
      if (value.length > 0) {
        record(node, value);
      }
      return;
    }

    if (ts.isJsxAttribute(node)) {
      const attrName = node.name.getText(sf);
      if (UI_ATTR_NAMES.has(attrName) && node.initializer) {
        if (ts.isStringLiteral(node.initializer)) {
          record(node.initializer, node.initializer.text);
        } else if (
          ts.isJsxExpression(node.initializer) &&
          node.initializer.expression &&
          ts.isStringLiteralLike(node.initializer.expression)
        ) {
          record(node.initializer.expression, node.initializer.expression.text);
        }
      }
      return;
    }

    if (ts.isJsxExpression(node) && node.expression && !isInsideTypeOrImport(node)) {
      if (ts.isStringLiteralLike(node.expression)) {
        record(node.expression, node.expression.text);
      }
    }

    if (ts.isPropertyAssignment(node) && !isInsideTypeOrImport(node)) {
      const keyName = node.name.getText(sf).replace(/^['"]|['"]$/g, '');
      if (UI_ATTR_NAMES.has(keyName) && ts.isStringLiteralLike(node.initializer)) {
        record(node.initializer, node.initializer.text);
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);
  return extracted;
}

export function scanCopyWall(text, filePath = 'probe.tsx') {
  const hits = [];
  if (filePath.endsWith('.json')) {
    const lines = text.split('\n');
    lines.forEach((line, idx) => {
      for (const rule of FORBIDDEN_PUNCT_PATTERNS) {
        if (rule.re.test(line)) {
          hits.push({ line: idx + 1, rule: rule.name, snippet: line.trim().slice(0, 48) });
        }
      }
    });
    return hits;
  }

  if (ts) {
    const strings = extractUiStringsFromAst(text, filePath);
    for (const item of strings) {
      checkString(item.value, item.line, hits, filePath);
    }
    return hits;
  }

  const lines = text.split('\n');
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (
      trimmed.startsWith('import ') ||
      trimmed.startsWith('export type ') ||
      trimmed.startsWith('export interface ') ||
      trimmed.startsWith('type ') ||
      trimmed.startsWith('interface ')
    ) {
      return;
    }
    const jsxMatches = line.match(/>([^<>{}]+)</g) || [];
    for (const match of jsxMatches) {
      checkString(match.slice(1, -1), idx + 1, hits, filePath);
    }
  });
  return hits;
}

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) {
    return acc;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.next', 'out', 'dist'].includes(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, acc);
    } else if (['.tsx', '.ts', '.json'].includes(path.extname(entry.name))) {
      acc.push(full);
    }
  }
  return acc;
}

function loadConfig(root) {
  const cfgPath = path.join(root, 'scaffold.config.json');
  if (!fs.existsSync(cfgPath)) {
    return { surfaces: { pc: true, h5: true, wallboard: true } };
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    surfaces: { pc: true, h5: true, wallboard: true, ...(parsed.surfaces || {}) }
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  if (process.argv.includes('--self-test')) {
    const badPunct = scanCopyWall('<div>演示标题（禁用括号）SLA</div>', 'bad.tsx');
    const badJargon = scanCopyWall('<div>请配置字段以完成 CRUD 操作</div>', 'bad-jargon.tsx');
    const goodIdentifiers = scanCopyWall(
      [
        "import { useDemoStore } from '@/store/demoStore';",
        'type DemoEntity = { field: string };',
        'export function CrudWorkspace() {',
        '  const store = useDemoStore();',
        '  return <DomainCrudPage title="组织机构" data-id={store.id} />;',
        '}'
      ].join('\n'),
      'good.tsx'
    );
    const allowedMenuRoute = scanCopyWall('<div>路由地址</div>', 'apps/pc-admin/src/app/(admin)/menus/page.tsx');

    if (
      badPunct.length < 2 ||
      !badJargon.some((h) => h.rule === 'jargon-field') ||
      !badJargon.some((h) => h.rule === 'jargon-crud') ||
      goodIdentifiers.length > 0 ||
      allowedMenuRoute.length > 0
    ) {
      console.error('SELF-TEST FAILED: verify-copy-wall AST probe check failed', {
        badPunct,
        badJargon,
        goodIdentifiers,
        allowedMenuRoute
      });
      process.exit(1);
    }
    console.log(`SELF-TEST PASSED: verify-copy-wall (${ts ? 'TypeScript AST' : 'JSX fallback'}) caught punct/jargon violations and ignored identifiers`);
    process.exit(0);
  }

  const root = process.cwd();
  const config = loadConfig(root);
  const candidateDirs = [];
  if (config.surfaces.pc) {
    candidateDirs.push(path.join(root, 'apps/pc-admin/src'));
  }
  if (config.surfaces.h5) {
    candidateDirs.push(path.join(root, 'apps/h5-mobile/src'));
  }
  const candidateFiles = [
    path.join(root, 'contracts/dual-end-contract.json'),
    path.join(root, 'contracts/archetype-registry.json')
  ];
  const files = [
    ...candidateDirs.filter((dir) => fs.existsSync(dir)).flatMap((dir) => walk(dir)),
    ...candidateFiles.filter((file) => fs.existsSync(file))
  ];

  let failed = 0;
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(root, file);
    const hits = scanCopyWall(content, rel);
    if (hits.length > 0) {
      failed += hits.length;
      console.error(`COPY WALL VIOLATION ${rel} line ${hits[0].line} (${hits[0].rule}: ${hits[0].snippet})`);
    }
  }

  if (failed > 0) {
    process.exit(1);
  }
  console.log(`PASS verify-copy-wall (${files.length} files clean, ${ts ? 'TypeScript AST' : 'JSX fallback'})`);
}
