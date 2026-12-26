import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function extractDrawerBlocks(src) {
  const blocks = [];
  const openRe = /<Drawer(?=[\s>/])/g;
  let match = openRe.exec(src);
  while (match !== null) {
    const start = match.index;
    const closeTag = '</Drawer>';
    const endIdx = src.indexOf(closeTag, start);
    if (endIdx !== -1) {
      blocks.push(src.slice(start, endIdx + closeTag.length));
      openRe.lastIndex = endIdx + closeTag.length;
    } else {
      blocks.push(src.slice(start));
      break;
    }
    match = openRe.exec(src);
  }
  return blocks;
}

function extractFunctionBlock(src, fnName) {
  const marker = `export function ${fnName}`;
  const start = src.indexOf(marker);
  if (start === -1) {
    return '';
  }
  const nextExport = src.indexOf('\nexport function ', start + marker.length);
  return nextExport === -1 ? src.slice(start) : src.slice(start, nextExport);
}

function collectPageFiles(baseDir, acc = []) {
  if (!fs.existsSync(baseDir)) {
    return acc;
  }
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    const full = path.join(baseDir, entry.name);
    if (entry.isDirectory()) {
      collectPageFiles(full, acc);
    } else if (entry.name === 'page.tsx') {
      acc.push({
        path: full.replace(/\\/g, '/'),
        content: fs.readFileSync(full, 'utf8')
      });
    }
  }
  return acc;
}

function collectDynamicRouteDirs(baseDir, rootDir, acc = []) {
  if (!fs.existsSync(baseDir)) {
    return acc;
  }
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const full = path.join(baseDir, entry.name);
    const rel = path.relative(rootDir, full).replace(/\\/g, '/');
    if (/\[[^\]]+\]/.test(entry.name)) {
      acc.push(rel);
    }
    collectDynamicRouteDirs(full, rootDir, acc);
  }
  return acc;
}

function collectTsxFiles(baseDir, acc = []) {
  if (!fs.existsSync(baseDir)) {
    return acc;
  }
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    const full = path.join(baseDir, entry.name);
    if (entry.isDirectory()) {
      collectTsxFiles(full, acc);
    } else if (entry.name.endsWith('.tsx')) {
      acc.push({
        path: full.replace(/\\/g, '/'),
        content: fs.readFileSync(full, 'utf8')
      });
    }
  }
  return acc;
}

function collectTsAndTsxFiles(baseDir, acc = []) {
  if (!fs.existsSync(baseDir)) {
    return acc;
  }
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    const full = path.join(baseDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'out' || entry.name === 'dist') {
        continue;
      }
      collectTsAndTsxFiles(full, acc);
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      acc.push({
        path: full.replace(/\\/g, '/'),
        content: fs.readFileSync(full, 'utf8')
      });
    }
  }
  return acc;
}

const READ_ONLY_BLUEPRINTS = [
  'apps/pc-admin/src/app/(admin)/templates/detail-workflow/page.tsx',
  'apps/pc-admin/src/app/(admin)/templates/split-pane/page.tsx'
];

const FORBIDDEN_BLUEPRINT_TOKENS = [
  '推进节点',
  '回退节点',
  'handleToggleStatus'
];

const DIRECT_ADMIN_UI_SDK_RE = /\b(?:from|import)\s+['"]@ui-sdk\/(?:react|core)(?:\/[^'"]*)?['"]/;
const WALLBOARD_UI_SDK_RE = /\b(?:from|import)\s+['"]@ui-sdk\//;
const SUBTITLE_PROP_RE = /<(?:PageHeader|FormPageShell|AdvancedDetailShell|StepWizardShell)\b[^>]*\bsubtitle\s*=/s;
const SCOPED_SHADOW_GRADIENT_RE = /\b(?:shadow-lg|shadow-xl|bg-gradient-)/;

function findNestedCardErrors(src, normalizedPath) {
  const errors = [];
  const tagRe = /<\/?Card(?:\s[^>]*)?\/?>/g;
  let depth = 0;
  let m;
  while ((m = tagRe.exec(src)) !== null) {
    const token = m[0];
    if (token.startsWith('</')) {
      depth = Math.max(0, depth - 1);
    } else if (token.endsWith('/>')) {
      if (depth >= 1) {
        errors.push(`Nested <Card> inside <Card> banned in ${normalizedPath}`);
        break;
      }
    } else {
      if (depth >= 1) {
        errors.push(`Nested <Card> inside <Card> banned in ${normalizedPath}`);
        break;
      }
      depth += 1;
    }
  }
  return errors;
}

function findNestedModalErrors(src, normalizedPath) {
  const errors = [];
  const tagRe = /<\/?(?:Dialog|Drawer)(?=[\s>/])[^>]*\/?>/g;
  const stack = [];
  let m;
  while ((m = tagRe.exec(src)) !== null) {
    const token = m[0];
    if (token.startsWith('</')) {
      const name = token.slice(2, token.indexOf('>')).trim();
      for (let s = stack.length - 1; s >= 0; s--) {
        if (stack[s] === name) {
          stack.length = s;
          break;
        }
      }
    } else {
      const nameMatch = token.match(/^<(Dialog|Drawer)/);
      const name = nameMatch ? nameMatch[1] : '';
      const selfClose = token.endsWith('/>');
      if (stack.length >= 1) {
        errors.push(`Gate P6 No Nested Modals: <${name}> nested inside <${stack[stack.length - 1]}> in ${normalizedPath}`);
        break;
      }
      if (!selfClose && name) {
        stack.push(name);
      }
    }
  }
  return errors;
}

export function findEditableSubTableInsideDrawer(src, normalizedPath) {
  const errors = [];
  const stack = [];
  let i = 0;
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      i++;
      while (i < len) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === q) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '<') {
      const next = src[i + 1] || '';
      if (next === '/' || /[A-Za-z]/.test(next)) {
        const isClose = next === '/';
        let j = isClose ? i + 2 : i + 1;
        let name = '';
        while (j < len && /[A-Za-z0-9._-]/.test(src[j])) {
          name += src[j];
          j++;
        }
        let braceDepth = 0;
        let closed = false;
        let selfClose = false;
        while (j < len) {
          const c = src[j];
          if (braceDepth === 0 && (c === "'" || c === '"' || c === '`')) {
            const q = c;
            j++;
            while (j < len) {
              if (src[j] === '\\') {
                j += 2;
                continue;
              }
              if (src[j] === q) {
                j++;
                break;
              }
              j++;
            }
            continue;
          }
          if (c === '{') {
            braceDepth++;
          } else if (c === '}' && braceDepth > 0) {
            braceDepth--;
          } else if (braceDepth === 0 && c === '>') {
            let k = j - 1;
            while (k > i && /\s/.test(src[k])) {
              k--;
            }
            selfClose = !isClose && src[k] === '/';
            closed = true;
            j++;
            break;
          }
          j++;
        }
        if (closed && name) {
          if (isClose) {
            for (let s = stack.length - 1; s >= 0; s--) {
              if (stack[s] === name) {
                stack.length = s;
                break;
              }
            }
          } else {
            const restrictedSubTable = name === 'EditableSubTable' || name === 'TreeTableShell';
            const container = ['Drawer', 'Sheet', 'Dialog'].find((c) => stack.includes(c));
            if (restrictedSubTable && container) {
              errors.push(`HARD GATE: <${name}> is strictly banned inside <${container}> ancestor in ${normalizedPath}`);
            }
            if (!selfClose) {
              stack.push(name);
            }
          }
          i = j;
          continue;
        }
      }
    }
    i++;
  }
  return errors;
}

export function findNonLinkRowActionButtons(src, normalizedPath) {
  const errors = [];
  const rowActionsRe = /\browActions\s*=\s*\{/g;
  let match;
  while ((match = rowActionsRe.exec(src)) !== null) {
    let i = match.index + match[0].length - 1;
    let braceDepth = 0;
    let blockEnd = -1;
    while (i < src.length) {
      const ch = src[i];
      if (ch === "'" || ch === '"' || ch === '`') {
        const q = ch;
        i++;
        while (i < src.length) {
          if (src[i] === '\\') {
            i += 2;
            continue;
          }
          if (src[i] === q) {
            i++;
            break;
          }
          i++;
        }
        continue;
      }
      if (ch === '{') {
        braceDepth++;
      } else if (ch === '}') {
        braceDepth--;
        if (braceDepth === 0) {
          blockEnd = i;
          break;
        }
      }
      i++;
    }
    if (blockEnd === -1) {
      continue;
    }
    const block = src.slice(match.index, blockEnd + 1);
    const btnRe = /<Button(?=[\s>/])/g;
    let btnMatch;
    while ((btnMatch = btnRe.exec(block)) !== null) {
      let j = btnMatch.index + btnMatch[0].length;
      let attrBraceDepth = 0;
      let tagEnd = -1;
      while (j < block.length) {
        const c = block[j];
        if (attrBraceDepth === 0 && (c === "'" || c === '"' || c === '`')) {
          const q = c;
          j++;
          while (j < block.length) {
            if (block[j] === '\\') {
              j += 2;
              continue;
            }
            if (block[j] === q) {
              j++;
              break;
            }
            j++;
          }
          continue;
        }
        if (c === '{') {
          attrBraceDepth++;
        } else if (c === '}' && attrBraceDepth > 0) {
          attrBraceDepth--;
        } else if (attrBraceDepth === 0 && c === '>') {
          tagEnd = j;
          break;
        }
        j++;
      }
      if (tagEnd === -1) {
        continue;
      }
      const openingTag = block.slice(btnMatch.index, tagEnd + 1);
      if (!/\bvariant\s*=\s*(?:\{\s*)?['"](?:link|danger-link)['"]/.test(openingTag)) {
        errors.push(`Gate H Text-Only Row Actions Wall: non-link <Button> banned inside rowActions in ${normalizedPath}`);
      }
      btnRe.lastIndex = tagEnd + 1;
    }
    rowActionsRe.lastIndex = blockEnd + 1;
  }
  return errors;
}

function findOpeningTagEnd(src, startIdx) {
  let j = startIdx;
  let braceDepth = 0;
  while (j < src.length) {
    const c = src[j];
    if (braceDepth === 0 && (c === "'" || c === '"' || c === '`')) {
      const q = c;
      j++;
      while (j < src.length) {
        if (src[j] === '\\') {
          j += 2;
          continue;
        }
        if (src[j] === q) {
          j++;
          break;
        }
        j++;
      }
      continue;
    }
    if (c === '{') {
      braceDepth++;
    } else if (c === '}' && braceDepth > 0) {
      braceDepth--;
    } else if (braceDepth === 0 && c === '>') {
      return j;
    }
    j++;
  }
  return -1;
}

function findDataTableToolbarSmButtons(dataTableSrc) {
  const errors = [];
  if (!dataTableSrc) {
    return errors;
  }
  const btnRe = /<Button(?=[\s>/])/g;
  let btnMatch;
  while ((btnMatch = btnRe.exec(dataTableSrc)) !== null) {
    const tagEnd = findOpeningTagEnd(dataTableSrc, btnMatch.index + btnMatch[0].length);
    if (tagEnd === -1) {
      continue;
    }
    const openingTag = dataTableSrc.slice(btnMatch.index, tagEnd + 1);
    const hasSmSize = /\bsize\s*=\s*(?:\{\s*)?['"]sm['"]/.test(openingTag);
    if (!hasSmSize) {
      btnRe.lastIndex = tagEnd + 1;
      continue;
    }
    const isFaceted = openingTag.includes('data-slot="faceted-filter"');
    const isReset = openingTag.includes('data-slot="faceted-filter-reset"');
    const isRefresh = openingTag.includes('onRefresh');
    const isExport = openingTag.includes('handleExportCsv');
    if (isFaceted || isReset || isRefresh || isExport) {
      const label = isFaceted
        ? 'faceted-filter'
        : isReset
          ? 'faceted-filter-reset'
          : isRefresh
            ? 'refresh'
            : 'export';
      errors.push(`Gate P7 Ant Design 32px Toolbar Parity: DataTable.tsx ${label} button must NOT use size="sm"`);
    }
    btnRe.lastIndex = tagEnd + 1;
  }
  return errors;
}

function findPageHeaderSmButtons(src, normalizedPath) {
  const errors = [];
  const shellRe = /<(PageHeader|CrudWorkspace|TreeTableShell|AdvancedDetailShell|SplitMasterDetailShell|StepWizardShell)(?=[\s>/])/g;
  let match;
  while ((match = shellRe.exec(src)) !== null) {
    const shellName = match[1];
    const tagEnd = findOpeningTagEnd(src, match.index + match[0].length);
    if (tagEnd === -1) {
      continue;
    }
    const shellTag = src.slice(match.index, tagEnd + 1);
    const actionsMatch = shellTag.match(/\bactions\s*=\s*\{/);
    if (!actionsMatch) {
      shellRe.lastIndex = tagEnd + 1;
      continue;
    }
    let i = actionsMatch.index + actionsMatch[0].length - 1;
    let braceDepth = 0;
    let blockEnd = -1;
    while (i < shellTag.length) {
      const ch = shellTag[i];
      if (ch === "'" || ch === '"' || ch === '`') {
        const q = ch;
        i++;
        while (i < shellTag.length) {
          if (shellTag[i] === '\\') {
            i += 2;
            continue;
          }
          if (shellTag[i] === q) {
            i++;
            break;
          }
          i++;
        }
        continue;
      }
      if (ch === '{') {
        braceDepth++;
      } else if (ch === '}') {
        braceDepth--;
        if (braceDepth === 0) {
          blockEnd = i;
          break;
        }
      }
      i++;
    }
    if (blockEnd === -1) {
      shellRe.lastIndex = tagEnd + 1;
      continue;
    }
    const actionsBlock = shellTag.slice(actionsMatch.index, blockEnd + 1);
    const btnRe = /<Button(?=[\s>/])/g;
    let btnMatch;
    while ((btnMatch = btnRe.exec(actionsBlock)) !== null) {
      const btnEnd = findOpeningTagEnd(actionsBlock, btnMatch.index + btnMatch[0].length);
      if (btnEnd === -1) {
        continue;
      }
      const openingTag = actionsBlock.slice(btnMatch.index, btnEnd + 1);
      if (/\bsize\s*=\s*(?:\{\s*)?['"]sm['"]/.test(openingTag)) {
        errors.push(`Gate P7 Ant Design 32px Shell Action Parity: ${shellName} action <Button> must NOT use size="sm" in ${normalizedPath}`);
      }
      btnRe.lastIndex = btnEnd + 1;
    }
    shellRe.lastIndex = tagEnd + 1;
  }
  return errors;
}

function findGateP8DoubleMarginErrors(src, normalizedPath) {
  const errors = [];
  const wrapRe = /<div\b[^>]*\bclassName="[^"]*\bspace-y-4\b[^"]*"[^>]*>\s*(?:\{[^}]*\}\s*)*<(PageHeader|KpiRow)\b([^>]*)>/g;
  let match;
  while ((match = wrapRe.exec(src)) !== null) {
    const compName = match[1];
    const attrs = match[2] || '';
    if (!/\bclassName\s*=\s*(?:\{\s*)?['"][^'"]*\bmb-0\b/.test(attrs)) {
      errors.push(`Gate P8 Uniform 16px Spacing: space-y-4 wrapping <${compName}> without className="mb-0" in ${normalizedPath}`);
    }
  }
  return errors;
}

const CONFIG_LIST_PAGES = [
  'apps/pc-admin/src/app/(admin)/org/page.tsx',
  'apps/pc-admin/src/app/(admin)/users/page.tsx',
  'apps/pc-admin/src/app/(admin)/roles/page.tsx',
  'apps/pc-admin/src/app/(admin)/audit/page.tsx'
];

function findGateP9UnifiedToolbarErrors(dataTableSrc, treeTableShellSrc, pageFiles) {
  const errors = [];
  const crudBlock = extractFunctionBlock(dataTableSrc || '', 'CrudWorkspace');
  if (crudBlock) {
    const usesSlot = crudBlock.includes('TableFilterSlotProvider') || crudBlock.includes('TableFilterSlotContext.Provider');
    if (!usesSlot) {
      errors.push('Gate P9 Unified Table Toolbar: CrudWorkspace in DataTable.tsx must use TableFilterSlotProvider or TableFilterSlotContext');
    }
    if (/\{filters\s*&&\s*\(\s*<div[^>]*rounded-\[8px\]/.test(crudBlock)) {
      errors.push('Gate P9 Unified Table Toolbar: CrudWorkspace in DataTable.tsx must NOT render standalone outer filter card');
    }
  }
  if (treeTableShellSrc && treeTableShellSrc.includes('filters')) {
    const usesSlot = treeTableShellSrc.includes('TableFilterSlotProvider') || treeTableShellSrc.includes('TableFilterSlotContext.Provider');
    if (!usesSlot) {
      errors.push('Gate P9 Unified Table Toolbar: TreeTableShell.tsx must use TableFilterSlotProvider or TableFilterSlotContext');
    }
    if (/\{filters\s*&&\s*\(\s*<div[^>]*rounded-\[8px\]/.test(treeTableShellSrc)) {
      errors.push('Gate P9 Unified Table Toolbar: TreeTableShell.tsx must NOT render standalone outer filter card');
    }
  }
  for (const file of pageFiles) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    if (CONFIG_LIST_PAGES.some((cfg) => normalizedPath.endsWith(cfg))) {
      if (/\bkpis\s*=\s*\{/.test(file.content)) {
        errors.push(`Gate P9 Config-List KPI Restraint: kpis= prop banned on config list page ${normalizedPath}`);
      }
    }
  }
  return errors;
}

const FULL_VIEWPORT_SPLIT_PAGES = [
  'templates/agent-chat/page.tsx',
  'templates/helpdesk-inbox/page.tsx',
  'templates/agent-approvals/page.tsx',
  'templates/dashboard-workbench/page.tsx',
  'templates/app-workbench/page.tsx'
];

const LUCIDE_ICON_FALLBACK_RE = /^(?:Plus|Pencil|Printer|ArrowUpRight|CheckCheck|RotateCcw|Download|RefreshCw|Trash2|Settings|Search|Filter|Calendar|Clock|FileText|Upload|Edit|Eye|X|Check)$/;

function collectLucideIconNames(src) {
  const names = new Set();
  const importRe = /import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"]/g;
  let m;
  while ((m = importRe.exec(src)) !== null) {
    const parts = m[1].split(',');
    for (const part of parts) {
      const cleaned = part.trim();
      if (!cleaned) {
        continue;
      }
      const aliasParts = cleaned.split(/\s+as\s+/);
      const localName = (aliasParts[1] || aliasParts[0]).trim();
      if (/^[A-Z][A-Za-z0-9]*$/.test(localName)) {
        names.add(localName);
      }
    }
  }
  return names;
}

function findGateP10PrimitivesErrors(primitivesSrc) {
  const errors = [];
  if (!primitivesSrc) {
    return errors;
  }
  const forbiddenMbRe = /\bmb-(?:\[var\(--layout-gap\)\]|4\b|6\b)/;
  for (const compName of ['PageHeader', 'KpiRow']) {
    const block = extractFunctionBlock(primitivesSrc, compName);
    if (block && forbiddenMbRe.test(block)) {
      errors.push(`Gate P10b Root Spacing Invariant: ${compName} in primitives.tsx must NOT have default mb-[var(--layout-gap)], mb-4, or mb-6`);
    }
  }
  return errors;
}

function extractJsxTagFrom(src, startIdx) {
  let j = startIdx;
  let braceDepth = 0;
  let quote = null;
  while (j < src.length) {
    const c = src[j];
    if (quote) {
      if (c === '\\') {
        j += 2;
        continue;
      }
      if (c === quote) {
        quote = null;
      }
    } else {
      if (braceDepth === 0 && (c === "'" || c === '"' || c === '`')) {
        quote = c;
      } else if (c === '{') {
        braceDepth += 1;
      } else if (c === '}' && braceDepth > 0) {
        braceDepth -= 1;
      } else if (braceDepth === 0 && c === '>') {
        return src.slice(startIdx, j + 1);
      }
    }
    j += 1;
  }
  return '';
}

function findGateP10LayoutErrors(src, normalizedPath) {
  const errors = [];
  if (FULL_VIEWPORT_SPLIT_PAGES.some((suffix) => normalizedPath.endsWith(suffix))) {
    if (/<PageHeader\b/.test(src)) {
      errors.push(`Gate P10a Full-Viewport Split Workspace: <PageHeader> banned in ${normalizedPath}`);
    }
  }
  const topLevelSpaceYRe = /\breturn\s*\(\s*(?:<>\s*)?<div\b[^>]*\bclassName="[^"]*\bspace-y-[456]\b[^"]*"/;
  if (topLevelSpaceYRe.test(src)) {
    errors.push(`Gate P10b Top-Level Wrapper Ban: top-level space-y-4/5/6 wrapper banned in ${normalizedPath}`);
  }
  const lucideNames = collectLucideIconNames(src);
  const tagRe = /<([A-Z][A-Za-z0-9]*)\b[^>]*\bclassName="[^"]*\bmb-0\b[^"]*"[^>]*\/?>/g;
  let tagMatch;
  while ((tagMatch = tagRe.exec(src)) !== null) {
    const tagName = tagMatch[1];
    if (lucideNames.has(tagName) || LUCIDE_ICON_FALLBACK_RE.test(tagName)) {
      errors.push(`Gate P10b Icon mb-0 Ban: leaked mb-0 on Lucide icon <${tagName}> in ${normalizedPath}`);
      break;
    }
  }
  return errors;
}

function findGateP11SegmentedErrors(src, normalizedPath) {
  const errors = [];
  if (!/apps\/pc-admin\/src\/app\/\(admin\)\/templates\/.*\/page\.tsx$/.test(normalizedPath)) {
    return errors;
  }
  if (/helpdesk-inbox\/page\.tsx$/.test(normalizedPath)) {
    return errors;
  }
  const btnRe = /<button(?=[\s>/])/g;
  let match;
  while ((match = btnRe.exec(src)) !== null) {
    const tag = extractJsxTagFrom(src, match.index);
    if (/\brounded-full\b/.test(tag) && /(?:Filter|filter|Category|category|Priority|priority|statusFilter)/.test(tag)) {
      errors.push(`Gate P11a Unified SegmentedFilter: ad-hoc rounded-full filter <button> banned in ${normalizedPath}`);
      break;
    }
    btnRe.lastIndex = match.index + Math.max(1, tag.length);
  }
  return errors;
}

function findGateP11BannerErrors(domainMasterDetailPageSrc) {
  const errors = [];
  if (!domainMasterDetailPageSrc) {
    return errors;
  }
  if (/errorBanner\s*=\s*\{\s*<div\b/.test(domainMasterDetailPageSrc)) {
    errors.push('Gate P11b Master-Detail Empty Banner Guard: DomainMasterDetailPage.tsx must guard errorBanner={hasBanner ? (...) : undefined}');
  }
  return errors;
}

const AI_EXPLAINER_SLOP_RE = /(?:动态分锅引擎|引擎实时|自动重算|由蓝图自动生成)/;
const NON_BUSINESS_ROUTE_RE = /(?:^|\/)(?:templates|gallery)(?:\/|$)/;

function isBusinessPage(src, normalizedPath) {
  if (src.includes('data-page-role="business"') || src.includes("data-page-role='business'")) {
    return true;
  }
  if (NON_BUSINESS_ROUTE_RE.test(normalizedPath)) {
    return false;
  }
  return /\/page\.tsx$/.test(normalizedPath);
}

export function findGateP10ListFirstErrors(src, normalizedPath) {
  const errors = [];
  if (!isBusinessPage(src, normalizedPath)) {
    return errors;
  }
  const hasMainList = /<DataTable\b/.test(src);
  const hasInlineForm = /<form\b/.test(src) || /<EditableSubTable\b/.test(src);
  if (hasMainList && hasInlineForm) {
    const hasSeparateModeGuard =
      /\bmode\s*===\s*['"](?:list|create|edit|new|detail|form)['"]/.test(src) ||
      /\bviewMode\s*===\s*['"](?:list|create|edit|new|detail|form)['"]/.test(src) ||
      /\bactiveView\s*===\s*['"](?:list|create|edit|new|detail|form)['"]/.test(src);
    if (!hasSeparateModeGuard) {
      errors.push(`Gate P10 List-First & Zero Form+List Same-Page Tiling: business page must not render <form>/<EditableSubTable> with <DataTable> on the same default view in ${normalizedPath}`);
    }
  }
  return errors;
}

export function findGateP11DualListErrors(src, normalizedPath) {
  const errors = [];
  if (!/\/page\.tsx$/.test(normalizedPath)) {
    return errors;
  }
  if (NON_BUSINESS_ROUTE_RE.test(normalizedPath) && !src.includes('data-page-role="business"')) {
    return errors;
  }
  const tableMatches = src.match(/<(?:DataTable|table)\b/g) || [];
  if (tableMatches.length >= 2) {
    const hasTabsWrap = /<Tabs\b/.test(src) && /<TabsContent\b/.test(src);
    if (!hasTabsWrap) {
      errors.push(`Gate P11 Zero Un-Tabbed Dual Lists: found ${tableMatches.length} <DataTable>/<table> blocks without <Tabs>/<TabsContent> in ${normalizedPath}`);
    }
  }
  return errors;
}

export function findGateP12BannerAndDensityErrors(src, normalizedPath, adminShellSrc = '') {
  const errors = [];
  if (src && AI_EXPLAINER_SLOP_RE.test(src)) {
    const match = src.match(AI_EXPLAINER_SLOP_RE);
    errors.push(`Gate P12 Zero Semantic Explainer Slop Banner: forbidden token "${match[0]}" in ${normalizedPath}`);
  }
  if (adminShellSrc) {
    const compactDefaultState = /useState\s*<\s*LayoutDensity\s*>\s*\(\s*['"]compact['"]\s*\)/.test(adminShellSrc);
    const compactFallback = /dataset\.layoutDensity\s*=\s*['"]compact['"]/.test(adminShellSrc);
    if (compactDefaultState || compactFallback) {
      errors.push('Gate P12 Standard Spacing Default: AdminShell.tsx must default layoutDensity to "standard" (not "compact")');
    }
  }
  return errors;
}

const STARTER_ROUTE_RE = /^\/(?:users|org|roles|menus|audit)(?:[/?#]|$)/;
const GALLERY_HREF_RE = /(?:<Link\b[^>]*\bhref\s*=\s*(?:\{\s*)?['"]([^'"]+)['"]|\bhref\s*:\s*['"]([^'"]+)['"])/g;

export function checkPcHygiene({
  globalsCss,
  dataTableSrc,
  primitivesSrc,
  advancedDetailShellSrc = '',
  treeTableShellSrc = '',
  formPageShellSrc = '',
  adminShellSrc = '',
  stepWizardShellSrc = '',
  qaReviewHtmlExists = true,
  pcFaviconSvg = null,
  h5FaviconSvg = null,
  calendarViewSrc = '',
  domainMasterDetailPageSrc = '',
  responsiveChartBoxSrc = null,
  richTextEditorSrc = null,
  pageFiles = [],
  adminTsxFiles = [],
  pcSrcTsxFiles = [],
  wallboardFiles = [],
  allAppTsFiles = [],
  componentsJsonExists = true,
  utilsTsExists = true,
  pcPackageJson = '',
  shadcnUiFiles = {},
  contractMenus = [],
  isInstantiatedDemo = false
}) {
  const errors = [];
  const requiredTokens = [
    '--control-height: 32px',
    '--control-height-sm: 24px',
    '--control-height-lg: 40px',
    '--control-font-size: 14px',
    '--control-radius: 6px',
    '--control-padding-x-button: 15px',
    '--control-padding-x-input: 11px'
  ];
  for (const token of requiredTokens) {
    if (!globalsCss.includes(token)) {
      errors.push(`Missing AntD v5 token: ${token}`);
    }
  }
  if (dataTableSrc.includes('列设置')) {
    errors.push('Gate H No Column Picker Wall: DataTable.tsx must not contain 列设置');
  }
  if (!dataTableSrc.includes('sticky right-0 w-px whitespace-nowrap')) {
    errors.push('DataTable missing sticky right shrink-to-fit action column');
  }
  if (primitivesSrc.includes('CardDescription')) {
    errors.push('Primitives must not expose filler CardDescription');
  }

  const pageHeaderBlock = extractFunctionBlock(primitivesSrc, 'PageHeader');
  if (!pageHeaderBlock.includes('min-h-[var(--control-height)]')) {
    errors.push('PageHeader in primitives.tsx must include min-h-[var(--control-height)]');
  }

  const drawerBlock = extractFunctionBlock(primitivesSrc, 'Drawer');
  const drawerUsesSheet = drawerBlock.includes('<Sheet') && drawerBlock.includes('onOpenChange');
  const drawerUsesManualBackdrop = drawerBlock.includes('onClick={onClose}') && drawerBlock.includes('stopPropagation');
  if (!drawerUsesSheet && !drawerUsesManualBackdrop) {
    errors.push('Drawer in primitives.tsx must use Sheet with onOpenChange or onClick={onClose} and stopPropagation');
  }

  const statusBadgeBlock = extractFunctionBlock(primitivesSrc, 'StatusBadge');
  if (statusBadgeBlock) {
    if (!statusBadgeBlock.includes('data-status-badge="dot"') || !statusBadgeBlock.includes('h-1.5 w-1.5')) {
      errors.push('Gate J1 Status Dot Badge: StatusBadge in primitives.tsx must render data-status-badge="dot" with h-1.5 w-1.5 dot');
    }
    const forbiddenStatusBadgePatterns = [
      { cls: 'bg-emerald-50', re: /\bbg-emerald-50\b/ },
      { cls: 'bg-amber-50', re: /\bbg-amber-50\b/ },
      { cls: 'bg-rose-50', re: /\bbg-rose-50\b/ },
      { cls: 'bg-blue-50', re: /\bbg-blue-50\b/ },
      { cls: 'border-emerald', re: /\bborder-emerald\b/ },
      { cls: 'border-amber', re: /\bborder-amber\b/ },
      { cls: 'border-rose', re: /\bborder-rose\b/ },
      { cls: 'border-blue', re: /\bborder-blue\b/ }
    ];
    for (const { cls, re } of forbiddenStatusBadgePatterns) {
      if (re.test(statusBadgeBlock)) {
        errors.push(`Gate J1 Status Dot Badge: forbidden pill/border class ${cls} inside StatusBadge`);
      }
    }
  }

  if (advancedDetailShellSrc) {
    const valueLineMatch = advancedDetailShellSrc.match(/<div[^>]*>[\s\S]{0,120}\{item\.value\}/);
    if (valueLineMatch && valueLineMatch[0].includes('truncate')) {
      errors.push('AdvancedDetailShell.tsx must not put truncate on item.value container');
    }
    if (!advancedDetailShellSrc.includes('data-slot="back-arrow"')) {
      errors.push('AdvancedDetailShell.tsx must include minimal left-arrow return data-slot="back-arrow"');
    }
  }

  if (formPageShellSrc && !formPageShellSrc.includes('data-slot="back-arrow"')) {
    errors.push('FormPageShell.tsx must include minimal left-arrow return data-slot="back-arrow"');
  }

  if (adminShellSrc) {
    if (!adminShellSrc.includes('h-screen') || !adminShellSrc.includes('overflow-hidden')) {
      errors.push('AdminShell.tsx must use h-screen and overflow-hidden for independent sidebar scroll');
    }
    const requiredShellSlots = [
      'sidebar-collapse-toggle',
      'header-breadcrumbs',
      'multi-tab-bar',
      'command-palette-trigger',
      'theme-switcher-trigger',
      'theme-mode-toggle'
    ];
    for (const slot of requiredShellSlots) {
      if (!adminShellSrc.includes(slot)) {
        const prefix = slot.startsWith('theme-')
          ? 'Gate G Theme Switcher Wall'
          : 'Gate F Enterprise Shell Chrome Wall';
        errors.push(`${prefix}: AdminShell.tsx missing ${slot}`);
      }
    }
    if (adminShellSrc.includes('qa-review-entry')) {
      errors.push('Gate F Enterprise Shell Chrome Wall: AdminShell.tsx must NOT contain qa-review-entry');
    }
    if (adminShellSrc.includes('DEFAULT_EXPANDED_GROUPS')) {
      errors.push('Gate J2 All-Expanded Sidebar: AdminShell.tsx must NOT define partial DEFAULT_EXPANDED_GROUPS');
    }
    if (adminShellSrc.includes('.slice(0, 1)')) {
      errors.push('Gate J2 Vector Brand Logo: AdminShell.tsx must NOT use .slice(0, 1) letter fallback');
    }
    if (!adminShellSrc.includes('data-brand-logo="icon"')) {
      errors.push('Gate J2 Vector Brand Logo: AdminShell.tsx missing data-brand-logo="icon"');
    }
    if (!adminShellSrc.includes('data-sidebar-group')) {
      errors.push('Gate J2 All-Expanded Sidebar: AdminShell.tsx missing data-sidebar-group');
    }
    if (adminShellSrc.includes('快速搜索菜单')) {
      errors.push('Gate F Enterprise Shell Chrome Wall: AdminShell.tsx must NOT contain 快速搜索菜单');
    }
  }
  if (!qaReviewHtmlExists) {
    errors.push('Gate F Enterprise Shell Chrome Wall: apps/pc-admin/public/qa-review.html must exist on disk');
  }

  const checkFaviconSvg = (label, svgContent) => {
    if (svgContent === null) {
      return;
    }
    if (!svgContent || !svgContent.includes('<svg')) {
      errors.push(`Gate J3 Vector SVG Favicon: ${label} missing or lacks <svg`);
      return;
    }
    if (!/(?:<path|<polygon|<rect)\b/.test(svgContent)) {
      errors.push(`Gate J3 Vector SVG Favicon: ${label} lacks vector geometry (<path/<polygon/<rect)`);
    }
    if (/<text\b/i.test(svgContent)) {
      errors.push(`Gate J3 Vector SVG Favicon: ${label} must NOT contain <text> elements`);
    }
  };
  checkFaviconSvg('apps/pc-admin/public/favicon.svg', pcFaviconSvg);
  checkFaviconSvg('apps/h5-mobile/public/favicon.svg', h5FaviconSvg);

  if (stepWizardShellSrc) {
    const centeredMatches = stepWizardShellSrc.match(/mx-auto\s+w-full\s+max-w-/g) || [];
    if (centeredMatches.length < 2) {
      errors.push('Gate I Layout Polish Wall: StepWizardShell.tsx must wrap children in mx-auto w-full max-w-* for both vertical and horizontal modes');
    }
  }

  const normalizedCss = globalsCss.toLowerCase();
  if (!normalizedCss.includes('[data-theme="dark"]')) {
    errors.push('Gate G Theme Switcher Wall: globals.css missing [data-theme="dark"] block');
  }
  const requiredAntdBrandHex = [
    '#1677ff',
    '#f5222d',
    '#fa541c',
    '#faad14',
    '#13c2c2',
    '#52c41a',
    '#2f54eb',
    '#722ed1'
  ];
  for (const hex of requiredAntdBrandHex) {
    if (!normalizedCss.includes(hex)) {
      errors.push(`Gate G Theme Switcher Wall: globals.css missing Ant Design brand color ${hex}`);
    }
  }

  if (calendarViewSrc) {
    const hasViewBtnSlot = calendarViewSrc.includes('data-slot="calendar-view-btn"');
    if (!hasViewBtnSlot) {
      errors.push('CalendarMonthDayView.tsx must preserve data-slot="calendar-view-btn"');
    }
  }

  const seenAdminPaths = new Set();
  for (const file of [...adminTsxFiles, ...pageFiles]) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    if (seenAdminPaths.has(normalizedPath)) {
      continue;
    }
    seenAdminPaths.add(normalizedPath);
    if (DIRECT_ADMIN_UI_SDK_RE.test(file.content)) {
      errors.push(`UI SDK Encapsulation Wall: direct @ui-sdk import banned in admin file ${normalizedPath}`);
    }
    if (SUBTITLE_PROP_RE.test(file.content)) {
      errors.push(`Zero subtitles rule: subtitle= prop banned on shell in ${normalizedPath}`);
    }
    errors.push(...findNestedCardErrors(file.content, normalizedPath));
    if (SCOPED_SHADOW_GRADIENT_RE.test(file.content)) {
      errors.push(`Scoped style rule: shadow-lg/shadow-xl/bg-gradient- banned in business page ${normalizedPath}`);
    }
    if (file.content.includes('详情处理')) {
      errors.push(`Row action rule: forbidden button label "详情处理" in ${normalizedPath}`);
    }
    errors.push(...findNonLinkRowActionButtons(file.content, normalizedPath));
  }

  for (const file of wallboardFiles) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    if (WALLBOARD_UI_SDK_RE.test(file.content) || file.content.includes('@ui-sdk/')) {
      errors.push(`UI SDK Encapsulation Wall: @ui-sdk import banned in wallboard ${normalizedPath}`);
    }
  }

  const seenSubTablePaths = new Set();
  for (const file of [...pcSrcTsxFiles, ...adminTsxFiles, ...pageFiles]) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    if (seenSubTablePaths.has(normalizedPath)) {
      continue;
    }
    seenSubTablePaths.add(normalizedPath);
    errors.push(...findEditableSubTableInsideDrawer(file.content, normalizedPath));
  }

  for (const file of pageFiles) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    if (/\[[^\]]+\]/.test(normalizedPath)) {
      errors.push(`Dynamic route segment banned: ${normalizedPath}`);
    }
    if (
      normalizedPath.endsWith('apps/pc-admin/src/app/(admin)/requisitions/new/page.tsx') &&
      file.content.includes('footerLeft')
    ) {
      errors.push(`Duplicate total prop footerLeft banned in ${normalizedPath}`);
    }
    if (READ_ONLY_BLUEPRINTS.some((bp) => normalizedPath.endsWith(bp))) {
      for (const forbidden of FORBIDDEN_BLUEPRINT_TOKENS) {
        if (file.content.includes(forbidden)) {
          errors.push(`Blueprint page must be read-only (found ${forbidden}): ${normalizedPath}`);
        }
      }
    }
    const drawers = extractDrawerBlocks(file.content);
    drawers.forEach((drawer, idx) => {
      const controls = drawer.match(/<(?:Input|Select|textarea)(?=[\s>/])/g) || [];
      if (controls.length > 6) {
        errors.push(`Drawer #${idx + 1} in ${normalizedPath} has ${controls.length} controls (max 6)`);
      }
    });
    if (normalizedPath.endsWith('apps/pc-admin/src/app/(admin)/page.tsx') && file.content.includes('业务类型样式总览')) {
      GALLERY_HREF_RE.lastIndex = 0;
      let hrefMatch;
      while ((hrefMatch = GALLERY_HREF_RE.exec(file.content)) !== null) {
        const target = hrefMatch[1] || hrefMatch[2] || '';
        if (STARTER_ROUTE_RE.test(target)) {
          errors.push(`Gate A Decoupled Archetype Gallery: ${normalizedPath} links to starter page ${target}`);
        }
      }
    }
    if (normalizedPath.endsWith('templates/kanban/page.tsx')) {
      if (!file.content.includes('draggable') || !file.content.includes('onDrop')) {
        errors.push(`Gate C Interactive Visualization: ${normalizedPath} must implement draggable and onDrop`);
      }
    }
    if (normalizedPath.endsWith('templates/gantt/page.tsx')) {
      if (!file.content.includes('onPointerDown') || !/(?:setScale|scaleMode|granularity|gantt-scale|刻度)/i.test(file.content)) {
        errors.push(`Gate C Interactive Visualization: ${normalizedPath} must implement onPointerDown and scale switcher`);
      }
    }
    if (normalizedPath.endsWith('templates/calendar/page.tsx')) {
      if (!file.content.includes('onDrop') && !file.content.includes('draggable')) {
        errors.push(`Gate C Interactive Visualization: ${normalizedPath} must implement onDrop or draggable`);
      }
    }
    if (normalizedPath.endsWith('templates/timeline/page.tsx')) {
      const hasLayoutSwitch = /(?:setLayout|layoutMode|timeline-layout|横向|纵向|布局)/i.test(file.content);
      const hasExpandState = /(?:expanded|setExpanded|toggleNode|toggleExpand|expandedIds|collapsed)/i.test(file.content);
      if (!hasLayoutSwitch || !hasExpandState) {
        errors.push(`Gate C Interactive Visualization: ${normalizedPath} must implement layout switcher and expandable node state`);
      }
    }
    if (/(?:templates\/dashboard-[^/]+\/page\.tsx|templates\/components-charts\/page\.tsx)$/.test(normalizedPath)) {
      const padRe = /\b(?:padLeft|padRight|padX|paddingX)\s*=\s*(\d+)/g;
      let padMatch;
      while ((padMatch = padRe.exec(file.content)) !== null) {
        const val = Number(padMatch[1]);
        if (val > 48) {
          errors.push(`Gate I Layout Polish Wall: excessive horizontal chart padding (${padMatch[0]} > 48) in ${normalizedPath}`);
        }
      }
      const svgRe = /<svg\b[\s\S]*?>/g;
      let svgMatch;
      while ((svgMatch = svgRe.exec(file.content)) !== null) {
        const tag = svgMatch[0];
        const fixedVb = tag.match(/viewBox="0 0 (\d+)\s+\d+"/);
        const isChartSvg = tag.includes('viewBox={') || (fixedVb && Number(fixedVb[1]) >= 250);
        if (isChartSvg && !/\bw-full\b/.test(tag)) {
          errors.push(`Gate I Layout Polish Wall: chart <svg> missing w-full in ${normalizedPath}`);
        }
      }
    }
  }

  if (domainMasterDetailPageSrc) {
    if (!domainMasterDetailPageSrc.includes('AdvancedDetailShell')) {
      errors.push('Gate B 3-Mode Master-Detail Separation: DomainMasterDetailPage.tsx must reference AdvancedDetailShell for detail mode');
    }
    if (!domainMasterDetailPageSrc.includes('edit-identity-bar')) {
      errors.push('Gate B 3-Mode Master-Detail Separation: DomainMasterDetailPage.tsx must reference edit-identity-bar for edit mode');
    }
  }

  const seenGateDPaths = new Set();
  for (const file of allAppTsFiles) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    if (seenGateDPaths.has(normalizedPath)) {
      continue;
    }
    seenGateDPaths.add(normalizedPath);
    if (file.content.includes('核销码')) {
      errors.push(`Gate D QR/Barcode-Only Voucher Wall: forbidden text "核销码" in ${normalizedPath}`);
    }
    if (file.content.includes('核销链接')) {
      errors.push(`Gate D QR/Barcode-Only Voucher Wall: forbidden text "核销链接" in ${normalizedPath}`);
    }
  }

  const seenGateEPaths = new Set();
  for (const file of pcSrcTsxFiles) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    if (seenGateEPaths.has(normalizedPath)) {
      continue;
    }
    seenGateEPaths.add(normalizedPath);
    if (
      file.content.includes('记录总数') &&
      file.content.includes('已办结项') &&
      file.content.includes('待跟进项') &&
      file.content.includes('覆盖分类')
    ) {
      errors.push(`Gate E Spec-Driven Business KPI Wall: hardcoded generic KPI 4-tuple banned in ${normalizedPath}`);
    }
  }

  if (advancedDetailShellSrc && advancedDetailShellSrc.includes('statusSteps')) {
    const stepIdx = advancedDetailShellSrc.indexOf('statusSteps.map');
    const stepBlock = stepIdx >= 0 ? advancedDetailShellSrc.slice(stepIdx, stepIdx + 1200) : advancedDetailShellSrc;
    if (/bg-emerald-|border-emerald-/.test(stepBlock)) {
      errors.push('Gate K1 Theme-Synced Flow Progress: AdvancedDetailShell.tsx statusSteps must NOT contain bg-emerald- or border-emerald-');
    }
    const finishUsesTheme = /'finish'[\s\S]{0,160}var\(--brand-primary\)/.test(stepBlock);
    const processUsesTheme = /'process'[\s\S]{0,160}var\(--brand-primary\)/.test(stepBlock);
    if (!finishUsesTheme || !processUsesTheme) {
      errors.push('Gate K1 Theme-Synced Flow Progress: AdvancedDetailShell.tsx statusSteps must use var(--brand-primary) for finish and process');
    }
  }

  if (adminShellSrc) {
    const navMatch = adminShellSrc.match(/<nav\b[^>]*>/g) || [];
    if (navMatch.length > 0) {
      const hasScrollbarNone = navMatch.some((tag) => tag.includes('scrollbar-none'));
      const hasScrollbarThin = navMatch.some((tag) => tag.includes('scrollbar-thin'));
      if (!hasScrollbarNone || hasScrollbarThin) {
        errors.push('Gate K2 Hidden Sidebar Scrollbar: AdminShell.tsx sidebar <nav> must include scrollbar-none and must NOT include scrollbar-thin');
      }
    }
    if (!globalsCss.includes('.scrollbar-none') || !globalsCss.includes('scrollbar-width: none') || !globalsCss.includes('::-webkit-scrollbar')) {
      errors.push('Gate K2 Hidden Sidebar Scrollbar: globals.css must define .scrollbar-none with scrollbar-width: none and ::-webkit-scrollbar');
    }
  }

  if (responsiveChartBoxSrc !== null) {
    if (!responsiveChartBoxSrc || !responsiveChartBoxSrc.includes('ResizeObserver') || !responsiveChartBoxSrc.includes('data-responsive-chart="true"')) {
      errors.push('Gate K3 True 100% Responsive Charts: ResponsiveChartBox.tsx must exist and use ResizeObserver with data-responsive-chart="true"');
    }
  }

  const gateK3ChartRoutes = [
    'templates/dashboard-analytics/page.tsx',
    'templates/components-charts/page.tsx'
  ];
  for (const file of pageFiles) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    if (gateK3ChartRoutes.some((route) => normalizedPath.endsWith(route))) {
      if (!file.content.includes('ResponsiveChartBox') && !file.content.includes('SpecChart')) {
        errors.push(`Gate K3 True 100% Responsive Charts: ${normalizedPath} must import ResponsiveChartBox or SpecChart`);
      }
      const chartSvgRe = /<svg\b[\s\S]*?>/g;
      let chartSvgMatch;
      while ((chartSvgMatch = chartSvgRe.exec(file.content)) !== null) {
        const tag = chartSvgMatch[0];
        if (tag.includes('preserveAspectRatio="xMidYMid meet"')) {
          errors.push(`Gate K3 True 100% Responsive Charts: ${normalizedPath} must NOT use preserveAspectRatio="xMidYMid meet" on chart SVG`);
        }
        if (/max-h-\[/.test(tag)) {
          errors.push(`Gate K3 True 100% Responsive Charts: ${normalizedPath} must NOT use max-h-[ on chart SVG`);
        }
      }
    }
  }

  if (stepWizardShellSrc) {
    if (/bg-emerald-|border-emerald-|bg-blue-50/.test(stepWizardShellSrc)) {
      errors.push('Gate L1 StepWizardShell Theme Sync: StepWizardShell.tsx must NOT contain bg-emerald-, border-emerald-, or bg-blue-50');
    }
    if (!stepWizardShellSrc.includes('var(--brand-primary)') || !stepWizardShellSrc.includes('var(--brand-primary-soft)')) {
      errors.push('Gate L1 StepWizardShell Theme Sync: StepWizardShell.tsx must use var(--brand-primary) and var(--brand-primary-soft)');
    }
  }

  if (richTextEditorSrc !== null) {
    if (!richTextEditorSrc || !richTextEditorSrc.includes('data-richtext-editor="true"')) {
      errors.push('Gate L2 RichTextEditor: RichTextEditor.tsx must exist with data-richtext-editor="true"');
    }
    const hasBatchList = pageFiles.some(
      (file) => /\bselectable\b/.test(file.content) && /\bbatchActions\b/.test(file.content)
    );
    if (!hasBatchList && !isInstantiatedDemo) {
      errors.push('Gate L2 Multi-Select Batch List: at least one admin page must use selectable with batchActions');
    }
  }

  if (primitivesSrc.includes('export function LoadingSpinner') || primitivesSrc.includes('export function SkeletonBlock')) {
    if (!primitivesSrc.includes('data-loading-spinner="true"')) {
      errors.push('Gate L3 Loading Primitives: LoadingSpinner in primitives.tsx must include data-loading-spinner="true"');
    }
    const skeletonFileHasAttr =
      typeof shadcnUiFiles['skeleton.tsx'] === 'string' &&
      shadcnUiFiles['skeleton.tsx'].includes('data-skeleton="true"');
    const usesShadcnSkeleton = primitivesSrc.includes('<Skeleton') && skeletonFileHasAttr;
    if (!primitivesSrc.includes('data-skeleton="true"') && !usesShadcnSkeleton) {
      errors.push('Gate L3 Loading Primitives: SkeletonBlock in primitives.tsx must include data-skeleton="true"');
    }
    const buttonBlock = extractFunctionBlock(primitivesSrc, 'Button');
    if (!buttonBlock.includes('loading')) {
      errors.push('Gate L3 Loading Primitives: Button in primitives.tsx must support loading prop');
    }
  } else if (richTextEditorSrc !== null) {
    errors.push('Gate L3 Loading Primitives: primitives.tsx must export LoadingSpinner and SkeletonBlock');
  }

  if (pcPackageJson) {
    if (!componentsJsonExists) {
      errors.push('Gate M1 shadcn/ui Config: apps/pc-admin/components.json must exist');
    }
    if (!utilsTsExists) {
      errors.push('Gate M1 shadcn/ui Config: apps/pc-admin/src/lib/utils.ts must exist');
    }
    const requiredDeps = [
      '@radix-ui/react-dialog',
      '@radix-ui/react-slot',
      'class-variance-authority',
      'clsx',
      'tailwind-merge',
      'sonner'
    ];
    for (const dep of requiredDeps) {
      if (!pcPackageJson.includes(`"${dep}"`)) {
        errors.push(`Gate M1 shadcn/ui Deps: apps/pc-admin/package.json missing dependency ${dep}`);
      }
    }
    if (pcPackageJson.includes('@ui-sdk')) {
      errors.push('Gate M1 No @ui-sdk: apps/pc-admin/package.json must NOT contain @ui-sdk');
    }
    for (const file of pcSrcTsxFiles) {
      if (file.content.includes('@ui-sdk')) {
        errors.push(`Gate M1 No @ui-sdk: @ui-sdk import banned in ${file.path.replace(/\\/g, '/')}`);
      }
    }
  }

  if (Object.keys(shadcnUiFiles).length > 0 || pcPackageJson) {
    const requiredShadcnAtoms = [
      'button.tsx',
      'input.tsx',
      'card.tsx',
      'table.tsx',
      'sheet.tsx',
      'alert-dialog.tsx',
      'tabs.tsx',
      'checkbox.tsx',
      'skeleton.tsx',
      'sonner.tsx'
    ];
    for (const atom of requiredShadcnAtoms) {
      if (!shadcnUiFiles[atom]) {
        errors.push(`Gate M2 Official shadcn/ui Atoms: missing apps/pc-admin/src/components/ui/${atom}`);
      }
    }
  }

  if (pcPackageJson) {
    const gateM3Tokens = [
      '--control-height: 32px',
      '--control-font-size: 14px',
      '--control-radius: 6px',
      '--radius-surface: 8px',
      '--antd-card-padding: 16px',
      '--antd-table-cell-padding-y: 12px',
      '--antd-table-cell-padding-x: 16px',
      '--primary: var(--brand-primary)'
    ];
    for (const token of gateM3Tokens) {
      if (!globalsCss.includes(token)) {
        errors.push(`Gate M3 AntD v5/v6 Token Bridge: globals.css missing ${token}`);
      }
    }
  }

  const requiredDarkOverrides = [
    '[data-theme="dark"] .bg-emerald-50',
    '[data-theme="dark"] .bg-amber-50',
    '[data-theme="dark"] .bg-blue-50',
    '[data-theme="dark"] .bg-rose-50',
    '[data-theme="dark"] .bg-red-50',
    '[data-theme="dark"] .bg-slate-200',
    '[data-theme="dark"] .border-emerald-200',
    '[data-theme="dark"] .border-amber-200',
    '[data-theme="dark"] .border-blue-200',
    '[data-theme="dark"] .text-emerald-700',
    '[data-theme="dark"] .text-amber-700',
    '[data-theme="dark"] .text-blue-700',
    '[data-theme="dark"] .text-rose-700'
  ];
  for (const selector of requiredDarkOverrides) {
    if (!globalsCss.includes(selector)) {
      errors.push(`Gate N Dark Mode Readiness Wall: globals.css missing ${selector}`);
    }
  }

  if (pcPackageJson && !pcPackageJson.includes('"@tanstack/react-table"')) {
    errors.push('Gate O1 Standard DataTable Engine: apps/pc-admin/package.json missing @tanstack/react-table');
  }
  if (dataTableSrc && dataTableSrc.includes('useReactTable')) {
    if (!dataTableSrc.includes('data-slot="table-toolbar"')) {
      errors.push('Gate O2 Standard DataTable Toolbar: DataTable.tsx must render conditional data-slot="table-toolbar"');
    }
    if (!dataTableSrc.includes('hasToolbarContent')) {
      errors.push('Gate O2 Standard DataTable Toolbar: DataTable.tsx must guard toolbar with hasToolbarContent');
    }
    if (!dataTableSrc.includes('<Checkbox')) {
      errors.push('Gate O2 Official shadcn Checkbox: DataTable.tsx must use <Checkbox />');
    }
  } else if (pcPackageJson) {
    errors.push('Gate O2 Standard DataTable Engine: DataTable.tsx must use useReactTable');
  }
  if (dataTableSrc && /type\s*=\s*["']checkbox["']/.test(dataTableSrc)) {
    errors.push('Gate O2 Official shadcn Checkbox: DataTable.tsx must NOT contain native type="checkbox"');
  }

  const seenGatePPaths = new Set();
  const gatePFiles = [...pcSrcTsxFiles, ...adminTsxFiles, ...pageFiles];
  const gatePColorLeftRe = /border-l-(?:blue|emerald|amber|rose|red|indigo|violet|\[var\(--brand-primary\)\])/;
  const gatePFontShiftRe = /font-normal[^}\n]{0,120}font-(?:semibold|bold)|font-(?:semibold|bold)[^}\n]{0,120}font-normal/;
  for (const file of gatePFiles) {
    const normalizedPath = file.path.replace(/\\/g, '/');
    if (seenGatePPaths.has(normalizedPath)) {
      continue;
    }
    const isAdminPageFile = normalizedPath.includes('apps/pc-admin/src/app/(admin)/');
    const isComponentFile = normalizedPath.includes('apps/pc-admin/src/components/');
    if (!isAdminPageFile && !isComponentFile) {
      continue;
    }
    seenGatePPaths.add(normalizedPath);

    if (/\b(?:Sparkles|Wand2)\b/.test(file.content)) {
      errors.push(`Gate P1 No Decorative Sparkles/Wand2: forbidden Sparkles or Wand2 usage in ${normalizedPath}`);
    }
    if (/\b(?:animate-ping|animate-bounce|drop-shadow)\b/.test(file.content)) {
      errors.push(`Gate P2 No Glow/Ping/Bounce/DropShadow: forbidden motion or shadow effect in ${normalizedPath}`);
    }
    if (!normalizedPath.endsWith('skeleton.tsx') && !normalizedPath.endsWith('loading.tsx') && /\banimate-pulse\b/.test(file.content)) {
      errors.push(`Gate P2 No Pulsing Dots: animate-pulse banned outside skeleton.tsx and loading.tsx in ${normalizedPath}`);
    }
    if (/>\s*提交\s*</.test(file.content)) {
      errors.push(`Gate P3 No Vague CTA: bare >提交< button label banned in ${normalizedPath}`);
    }
    if (isAdminPageFile && /\buppercase\b/.test(file.content)) {
      errors.push(`Gate P3 No Uppercase Eyebrows: uppercase class banned in ${normalizedPath}`);
    }
    if (/\bborder-l-[24]\b/.test(file.content)) {
      const hasBadLeftBorder = file.content.split('\n').some(
        (line) => !line.includes('&_blockquote') && gatePColorLeftRe.test(line)
      );
      if (hasBadLeftBorder) {
        errors.push(`Gate P4 No Colored Left Accent Borders: colored border-l-2/border-l-4 banned in ${normalizedPath}`);
      }
    }
    if (gatePFontShiftRe.test(file.content)) {
      errors.push(`Gate P5 No Font-Weight Shift on Selection: font-normal to font-semibold/bold toggle banned in ${normalizedPath}`);
    }
    errors.push(...findNestedModalErrors(file.content, normalizedPath));
    if (isAdminPageFile) {
      errors.push(...findPageHeaderSmButtons(file.content, normalizedPath));
      errors.push(...findGateP8DoubleMarginErrors(file.content, normalizedPath));
      errors.push(...findGateP10LayoutErrors(file.content, normalizedPath));
      errors.push(...findGateP10ListFirstErrors(file.content, normalizedPath));
      errors.push(...findGateP11SegmentedErrors(file.content, normalizedPath));
      errors.push(...findGateP11DualListErrors(file.content, normalizedPath));
      errors.push(...findGateP12BannerAndDensityErrors(file.content, normalizedPath));
      if (/verify-records\/page\.tsx$/.test(normalizedPath) && /模拟扫码核(?:验|销)台/.test(file.content)) {
        errors.push(`Gate P8 Inline Verify Bench Ban: permanent 模拟扫码核验台/模拟扫码核销台 card banned in ${normalizedPath}`);
      }
    }
  }
  errors.push(...findDataTableToolbarSmButtons(dataTableSrc));
  if (treeTableShellSrc && /\bgap-6\b/.test(treeTableShellSrc)) {
    errors.push('Gate P8 Uniform 16px Spacing: TreeTableShell.tsx must NOT use gap-6 (use gap-4)');
  }
  errors.push(...findGateP10PrimitivesErrors(primitivesSrc));
  errors.push(...findGateP9UnifiedToolbarErrors(dataTableSrc, treeTableShellSrc, pageFiles));
  errors.push(...findGateP11BannerErrors(domainMasterDetailPageSrc));
  errors.push(...findGateP12BannerAndDensityErrors('', '', adminShellSrc));

  if (Array.isArray(contractMenus) && contractMenus.length > 0 && pageFiles.length > 0) {
    const pageMap = new Map();
    for (const file of pageFiles) {
      const normalized = file.path.replace(/\\/g, '/');
      const marker = 'apps/pc-admin/src/app/(admin)';
      const idx = normalized.indexOf(marker);
      if (idx === -1) {
        continue;
      }
      const rel = normalized.slice(idx + marker.length).replace(/\/page\.tsx$/, '') || '/';
      pageMap.set(rel, file.content);
    }
    const skipTitleCheck = new Set([
      '/templates/detail-workflow'
    ]);
    const shellTitleRe = /<(?:PageHeader|DomainCrudPage|DomainMasterDetailPage|FormPageShell|StepWizardShell|TreeTableShell|CrudWorkspace)\b[^>]*\btitle\s*=\s*["']([^"']+)["']/s;
    const h1TitleRe = /<h1[^>]*>([^<{]+)<\/h1>/;
    for (const menu of contractMenus) {
      if (menu.terminal !== 'PC' && menu.terminal !== '双端') {
        continue;
      }
      if (skipTitleCheck.has(menu.path)) {
        continue;
      }
      const pageSrc = pageMap.get(menu.path);
      if (!pageSrc) {
        continue;
      }
      if (pageSrc.includes('<ResultStatusShell') || pageSrc.includes('<AdvancedDetailShell')) {
        continue;
      }
      let pageTitle = '';
      if (menu.path === '/templates/split-pane' || pageSrc.includes('<SplitMasterDetailShell')) {
        const h1Match = pageSrc.match(h1TitleRe);
        if (h1Match) {
          pageTitle = h1Match[1].trim();
        }
      }
      if (!pageTitle) {
        const titleMatch = pageSrc.match(shellTitleRe);
        if (titleMatch) {
          pageTitle = titleMatch[1].trim();
        }
      }
      if (pageTitle && pageTitle !== menu.name) {
        errors.push(`Gate Q MENU_PAGE_TITLE_PARITY: menu "${menu.name}" (${menu.path}) mismatches page title "${pageTitle}"`);
      }
    }
  }

  return errors;
}

if (process.argv.includes('--self-test')) {
  const baseErrs = checkPcHygiene({
    globalsCss: ':root { --control-height: 36px; }',
    dataTableSrc: '<table></table>',
    primitivesSrc: 'export function CardDescription() {}'
  });

  const validTokens = [
    '--control-height: 32px',
    '--control-height-sm: 24px',
    '--control-height-lg: 40px',
    '--control-font-size: 14px',
    '--control-radius: 6px',
    '--control-padding-x-button: 15px',
    '--control-padding-x-input: 11px',
    '[data-theme="dark"]',
    '[data-theme="dark"] .bg-emerald-50',
    '[data-theme="dark"] .bg-amber-50',
    '[data-theme="dark"] .bg-blue-50',
    '[data-theme="dark"] .bg-rose-50',
    '[data-theme="dark"] .bg-red-50',
    '[data-theme="dark"] .bg-slate-200',
    '[data-theme="dark"] .border-emerald-200',
    '[data-theme="dark"] .border-amber-200',
    '[data-theme="dark"] .border-blue-200',
    '[data-theme="dark"] .text-emerald-700',
    '[data-theme="dark"] .text-amber-700',
    '[data-theme="dark"] .text-blue-700',
    '[data-theme="dark"] .text-rose-700',
    '#1677ff',
    '#f5222d',
    '#fa541c',
    '#faad14',
    '#13c2c2',
    '#52c41a',
    '#2f54eb',
    '#722ed1',
    '.scrollbar-none { scrollbar-width: none; } .scrollbar-none::-webkit-scrollbar { display: none; }'
  ].join('; ');
  const validTable = 'sticky right-0 w-px whitespace-nowrap';
  const validPrimitives = [
    "import { Button as SdkButton } from '@ui-sdk/react/button';",
    'export function PageHeader() { return <div className="min-h-[var(--control-height)]" />; }',
    'export function Drawer() { return <div onClick={onClose}><div onClick={(e) => e.stopPropagation()} /></div>; }'
  ].join('\n');
  const validDetailShell = '<div data-slot="back-arrow" /><div className="text-sm">{item.value}</div>';
  const validFormShell = '<div data-slot="back-arrow" />';
  const validAdminShell = '<div className="flex h-screen overflow-hidden"><aside><div data-brand-logo="icon" /><button data-sidebar-group="g1" /><nav data-sidebar-nav="true" className="scrollbar-none" /></aside><div data-slot="sidebar-collapse-toggle" /><div data-slot="header-breadcrumbs" /><div data-slot="multi-tab-bar" /><div data-slot="command-palette-trigger" /><div data-slot="theme-switcher-trigger" /><div data-slot="theme-mode-toggle" /></div>';
  const validResponsiveChartBox = 'export function ResponsiveChartBox() { const ro = new ResizeObserver(() => {}); return <div data-responsive-chart="true" />; }';

  const probeDrawerSubtable = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
        content: '<Drawer open={true}><EditableSubTable /></Drawer>'
      }
    ]
  });

  const probeDrawer7Inputs = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/items/page.tsx',
        content: '<Drawer open={true}><Input /><Input /><Select /><Input /><textarea /><Input /><Input /></Drawer>'
      }
    ]
  });

  const probeDynamicRoute = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/orders/[id]/page.tsx',
        content: 'export default function Page() { return <div />; }'
      }
    ]
  });

  const probeFooterLeft = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/requisitions/new/page.tsx',
        content: '<EditableSubTable footerLeft={<div>合计</div>} />'
      }
    ]
  });

  const probePageHeaderHeight = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: [
      "import { Button as SdkButton } from '@ui-sdk/react/button';",
      'export function PageHeader() { return <div className="mb-4" />; }',
      'export function Drawer() { return <div onClick={onClose}><div onClick={(e) => e.stopPropagation()} /></div>; }'
    ].join('\n'),
    advancedDetailShellSrc: validDetailShell
  });

  const probeDrawerBackdrop = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: [
      "import { Button as SdkButton } from '@ui-sdk/react/button';",
      'export function PageHeader() { return <div className="min-h-[var(--control-height)]" />; }',
      'export function Drawer() { return <div><button onClick={onClose} /></div>; }'
    ].join('\n'),
    advancedDetailShellSrc: validDetailShell
  });

  const probeBlueprintWrite = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/detail-workflow/page.tsx',
        content: '<button>推进节点</button><button>回退节点</button>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/split-pane/page.tsx',
        content: 'const handleToggleStatus = () => {};'
      }
    ]
  });

  const probeDetailTruncate = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: '<div data-slot="back-arrow" /><div className="truncate text-sm">{item.value}</div>'
  });

  const probeDirectAdminSdk = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    adminTsxFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
        content: "import { createAgent } from '@ui-sdk/react/agent';"
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/users/page.tsx',
        content: "import { something } from '@ui-sdk/core/agent';"
      }
    ]
  });

  const probeWallboardSdk = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    wallboardFiles: [
      {
        path: 'apps/pc-admin/src/app/(wallboard)/wallboard/page.tsx',
        content: "import { Button } from '@ui-sdk/react/button';"
      }
    ]
  });

  const validShadcnAtoms = {
    'button.tsx': 'export function Button() {}',
    'input.tsx': 'export function Input() {}',
    'card.tsx': 'export function Card() {}',
    'table.tsx': 'export function Table() {}',
    'sheet.tsx': 'export function Sheet() {}',
    'alert-dialog.tsx': 'export function AlertDialog() {}',
    'tabs.tsx': 'export function Tabs() {}',
    'checkbox.tsx': 'export function Checkbox() {}',
    'skeleton.tsx': 'export function Skeleton() { return <div data-skeleton="true" />; }',
    'sonner.tsx': 'export function Toaster() {}'
  };
  const validPcPackageJson = JSON.stringify({
    dependencies: {
      '@radix-ui/react-dialog': '^1.0.0',
      '@radix-ui/react-slot': '^1.0.0',
      '@tanstack/react-table': '^8.21.3',
      'class-variance-authority': '^0.7.0',
      clsx: '^2.0.0',
      'tailwind-merge': '^3.0.0',
      sonner: '^2.0.0'
    }
  });
  const validGateMTokens = [
    validTokens,
    '--radius-surface: 8px',
    '--antd-card-padding: 16px',
    '--antd-table-cell-padding-y: 12px',
    '--antd-table-cell-padding-x: 16px',
    '--primary: var(--brand-primary)'
  ].join('; ');

  const probeGateMBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    componentsJsonExists: false,
    utilsTsExists: false,
    pcPackageJson: JSON.stringify({ dependencies: { '@ui-sdk/react': '^1.0.0' } }),
    shadcnUiFiles: { 'button.tsx': 'export function Button() {}' },
    pcSrcTsxFiles: [{ path: 'apps/pc-admin/src/bad.tsx', content: "import { X } from '@ui-sdk/react/x';" }]
  });

  const probeGateMGood = checkPcHygiene({
    globalsCss: validGateMTokens,
    dataTableSrc: `${validTable}; useReactTable; data-slot="table-toolbar"; hasToolbarContent; <Checkbox />`,
    primitivesSrc: [
      'export function PageHeader() { return <div className="min-h-[var(--control-height)]" />; }',
      'export function Drawer() { return <Sheet onOpenChange={() => {}} />; }',
      'export function Button({ loading }: { loading?: boolean }) { return <button disabled={loading} />; }',
      'export function LoadingSpinner() { return <span data-loading-spinner="true" />; }',
      'export function SkeletonBlock() { return <Skeleton />; }'
    ].join('\n'),
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    componentsJsonExists: true,
    utilsTsExists: true,
    pcPackageJson: validPcPackageJson,
    shadcnUiFiles: validShadcnAtoms
  });

  const probeCalendarViewBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    calendarViewSrc: '<SegmentedControlItem value="month" data-slot="calendar-toggle-month">月视图</SegmentedControlItem>'
  });

  const probeCalendarViewGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    calendarViewSrc: '<SegmentedControlItem value="month" render={<button data-slot="calendar-view-btn" />}>月视图</SegmentedControlItem>'
  });

  const probeV7RulesBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: '<div className="text-sm">{item.value}</div>',
    formPageShellSrc: '<div className="form" />',
    adminShellSrc: '<div className="flex min-h-screen"><aside /></div>',
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
        content: [
          'export const metadata = { description: "allowed" };',
          '<PageHeader title="订单" subtitle="禁用副标题" />',
          '<Card>',
          '  <Card className="shadow-lg bg-gradient-to-r">',
          '    <button>详情处理</button>',
          '  </Card>',
          '</Card>'
        ].join('\n')
      }
    ]
  });

  const probeMetadataGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
        content: 'export const metadata = { description: "ok" }; <PageHeader title="订单" /><Card><div /></Card><Card><div /></Card>'
      }
    ]
  });

  const probeNestedDrawerSubtable = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    pcSrcTsxFiles: [
      {
        path: 'apps/pc-admin/src/components/BadOrderEditor.tsx',
        content: '<Drawer open={open} onClose={() => setOpen(false)}><Card><div><EditableSubTable /></div></Card></Drawer>'
      }
    ]
  });

  const probeSiblingDrawerSubtableGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pcSrcTsxFiles: [
      {
        path: 'apps/pc-admin/src/components/GoodOrderPage.tsx',
        content: '<Drawer open={open} onClose={() => setOpen(false)}><Input /></Drawer><FormPageShell><EditableSubTable /></FormPageShell>'
      }
    ]
  });

  const probeGateABad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/page.tsx',
        content: 'const items = [{ href: "/users" }]; export default function Page() { return <div>业务类型样式总览<Link href="/org">组织</Link></div>; }'
      }
    ]
  });

  const probeGateBBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    domainMasterDetailPageSrc: 'export function DomainMasterDetailPage() { return <FormPageShell />; }'
  });

  const probeGateCBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/kanban/page.tsx',
        content: 'export default function Kanban() { return <div>static</div>; }'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/gantt/page.tsx',
        content: 'export default function Gantt() { return <div>static</div>; }'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/calendar/page.tsx',
        content: 'export default function Calendar() { return <div>static</div>; }'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/timeline/page.tsx',
        content: 'export default function Timeline() { return <div>static</div>; }'
      }
    ]
  });

  const probeV9Good = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    domainMasterDetailPageSrc: 'export function DomainMasterDetailPage() { return <><AdvancedDetailShell /><div data-slot="edit-identity-bar" /></>; }',
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/page.tsx',
        content: 'const items = [{ href: "/templates/list-table" }]; export default function Page() { return <div>业务类型样式总览<Link href="/templates/kanban">看板</Link></div>; }'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/kanban/page.tsx',
        content: '<div draggable onDrop={() => {}} />'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/gantt/page.tsx',
        content: '<div onPointerDown={() => {}} data-slot="gantt-scale" />'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/calendar/page.tsx',
        content: '<div onDrop={() => {}} />'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/timeline/page.tsx',
        content: 'const [layout, setLayout] = useState("vertical"); const [expandedIds, setExpandedIds] = useState([]);'
      }
    ]
  });

  const probeGateDBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    allAppTsFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/voucher-verify/page.tsx',
        content: 'export default function Voucher() { return <div>核销码 123456</div>; }'
      },
      {
        path: 'apps/h5-mobile/src/App.tsx',
        content: 'const link = "核销链接";'
      }
    ]
  });

  const probeGateEBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pcSrcTsxFiles: [
      {
        path: 'apps/pc-admin/src/components/DomainCrudPage.tsx',
        content: 'const kpis = ["记录总数", "已办结项", "待跟进项", "覆盖分类"];'
      }
    ]
  });

  const probeGateFBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: '<div className="flex h-screen overflow-hidden"><aside /><a data-slot="qa-review-entry" /></div>',
    qaReviewHtmlExists: false
  });

  const probeGateIBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    stepWizardShellSrc: 'isVertical ? <Card>{children}</Card> : <Card><div className="mx-auto w-full max-w-[760px]">{children}</div></Card>',
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/dashboard-analytics/page.tsx',
        content: 'const padLeft = 64; const el = <svg viewBox="0 0 560 220" className="h-[220px]" />;'
      }
    ]
  });

  const probeGateIGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    stepWizardShellSrc: 'isVertical ? <Card><div className="mx-auto w-full max-w-[680px] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">{children}</div></Card> : <Card><div className="mx-auto w-full max-w-[760px]">{children}</div></Card>',
    qaReviewHtmlExists: true,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/dashboard-analytics/page.tsx',
        content: 'import { ResponsiveChartBox } from \'@/components/ui/ResponsiveChartBox\'; const padLeft = 38; const padRight = 18; const el = <ResponsiveChartBox>{(width) => <svg viewBox={`0 0 ${width} 210`} className="block w-full" />}</ResponsiveChartBox>;'
      }
    ]
  });

  const probeGateGBad = checkPcHygiene({
    globalsCss: [
      '--control-height: 32px',
      '--control-height-sm: 24px',
      '--control-height-lg: 40px',
      '--control-font-size: 14px',
      '--control-radius: 6px',
      '--control-padding-x-button: 15px',
      '--control-padding-x-input: 11px',
      '#1677ff'
    ].join('; '),
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: '<div className="flex h-screen overflow-hidden"><aside /><div data-slot="sidebar-collapse-toggle" /><div data-slot="header-breadcrumbs" /><div data-slot="multi-tab-bar" /><div data-slot="command-palette-trigger" /></div>'
  });

  const probeGateHColumnPickerBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: `${validTable}; 列设置`,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell
  });

  const probeGateHRowActionBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    adminTsxFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/org/page.tsx',
        content: '<DataTable rowActions={(row) => (<Button size="sm" variant="ghost" onClick={() => openEdit(row)}>编辑</Button>)} />'
      }
    ]
  });

  const probeGateHRowActionGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    adminTsxFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/org/page.tsx',
        content: '<DataTable rowActions={(row) => (<><Button variant="link" onClick={() => openEdit(row)}>编辑</Button><Button variant="danger-link" onClick={() => del(row)}>删除</Button></>)} />'
      }
    ]
  });

  const probeGateJ1Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: [
      validPrimitives,
      'export function StatusBadge({ status }) { return <span className="bg-emerald-50 border-emerald-200">{status}</span>; }'
    ].join('\n'),
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell
  });

  const probeGateJ2Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: '<div className="flex h-screen overflow-hidden"><aside>{brandName.slice(0, 1)}</aside><div data-slot="sidebar-collapse-toggle" /><div data-slot="header-breadcrumbs" /><div data-slot="multi-tab-bar" /><div data-slot="command-palette-trigger" /><div data-slot="theme-switcher-trigger" /><div data-slot="theme-mode-toggle" /></div>' + ' const DEFAULT_EXPANDED_GROUPS = new Set();'
  });

  const probeGateJ3Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pcFaviconSvg: '<svg><text>A</text></svg>',
    h5FaviconSvg: ''
  });

  const probeGateJGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: [
      validPrimitives,
      'export function StatusBadge({ status }) { return <span data-status-badge="dot"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /><span>{status}</span></span>; }'
    ].join('\n'),
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pcFaviconSvg: '<svg viewBox="0 0 32 32"><rect width="32" height="32" /><path d="M1 1L2 2" /></svg>',
    h5FaviconSvg: '<svg viewBox="0 0 32 32"><rect width="32" height="32" /><path d="M1 1L2 2" /></svg>'
  });

  const probeGateK1Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: '<div data-slot="back-arrow" />{statusSteps.map((step) => step.status === \'finish\' ? \'bg-emerald-600 border-emerald-600\' : step.status === \'process\' ? \'bg-blue-600\' : \'\')}',
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell
  });

  const probeGateK2Bad = checkPcHygiene({
    globalsCss: validTokens.replace('.scrollbar-none { scrollbar-width: none; } .scrollbar-none::-webkit-scrollbar { display: none; }', ''),
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell.replace('scrollbar-none', 'scrollbar-thin')
  });

  const probeGateK3Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    responsiveChartBoxSrc: '',
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/dashboard-analytics/page.tsx',
        content: 'export default function Page() { return <svg className="w-full max-h-[260px]" viewBox="0 0 500 200" preserveAspectRatio="xMidYMid meet" />; }'
      }
    ]
  });

  const probeGateKGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: '<div data-slot="back-arrow" />{statusSteps.map((step) => step.status === \'finish\' ? \'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] border-[var(--brand-primary)]\' : step.status === \'process\' ? \'bg-[var(--brand-primary)] text-white\' : \'\')}',
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    responsiveChartBoxSrc: validResponsiveChartBox,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/dashboard-analytics/page.tsx',
        content: 'import { ResponsiveChartBox } from \'@/components/ui/ResponsiveChartBox\'; export default function Page() { return <ResponsiveChartBox>{(width) => <svg width="100%" height={200} viewBox={`0 0 ${width} 200`} className="block w-full" />}</ResponsiveChartBox>; }'
      }
    ]
  });

  const probeGateL1Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    stepWizardShellSrc: '<div className="mx-auto w-full max-w-xl bg-emerald-600 bg-blue-50/50" /><div className="mx-auto w-full max-w-xl" />'
  });

  const probeGateL2Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    richTextEditorSrc: '<div>plain editor</div>',
    pageFiles: []
  });

  const probeGateL3Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: [
      validPrimitives,
      'export function Button() { return <button />; }',
      'export function LoadingSpinner() { return <span />; }',
      'export function SkeletonBlock() { return <div />; }'
    ].join('\n')
  });

  const probeGateLGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: [
      validPrimitives,
      'export function Button({ loading }) { return <button disabled={loading} />; }',
      'export function LoadingSpinner() { return <span data-loading-spinner="true" />; }',
      'export function SkeletonBlock() { return <div data-skeleton="true" />; }'
    ].join('\n'),
    stepWizardShellSrc: '<div className="mx-auto w-full max-w-xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]" /><div className="mx-auto w-full max-w-xl" />',
    richTextEditorSrc: '<div data-richtext-editor="true" />',
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/list-table/page.tsx',
        content: '<DataTable selectable batchActions={<div />} />'
      }
    ]
  });

  const probeGateNBad = checkPcHygiene({
    globalsCss: validTokens.replace('[data-theme="dark"] .bg-emerald-50', ''),
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell
  });

  const probeGateNGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell
  });

  const probeGateOBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: `${validTable}; <input type="checkbox" />`,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pcPackageJson: JSON.stringify({ dependencies: {} })
  });

  const probeGateOGood = checkPcHygiene({
    globalsCss: validGateMTokens,
    dataTableSrc: `${validTable}; useReactTable; data-slot="table-toolbar"; hasToolbarContent; <Checkbox />`,
    primitivesSrc: [
      'export function PageHeader() { return <div className="min-h-[var(--control-height)]" />; }',
      'export function Drawer() { return <Sheet onOpenChange={() => {}} />; }',
      'export function Button({ loading }: { loading?: boolean }) { return <button disabled={loading} />; }',
      'export function LoadingSpinner() { return <span data-loading-spinner="true" />; }',
      'export function SkeletonBlock() { return <Skeleton />; }'
    ].join('\n'),
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    componentsJsonExists: true,
    utilsTsExists: true,
    pcPackageJson: validPcPackageJson,
    shadcnUiFiles: validShadcnAtoms
  });

  const probeGatePBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/bad-craft/page.tsx',
        content: [
          "import { Sparkles } from 'lucide-react';",
          '<span className="animate-ping" />',
          '<div className="border-l-2 border-l-[var(--brand-primary)]" />',
          '<button>提交</button>',
          '<span className="uppercase">tag</span>'
        ].join('\n')
      }
    ]
  });

  const probeGatePGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/good-craft/page.tsx',
        content: '<div className="bg-[var(--brand-primary-soft)]"><button>保存记录</button></div>'
      }
    ]
  });

  const probeGateP7Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: `${validTable}; <Button size="sm" variant="default" data-slot="faceted-filter">状态</Button>`,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/bad-header-btn/page.tsx',
        content: '<PageHeader title="测试" actions={<Button variant="primary" size="sm">新增</Button>} />'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/bad-shell-btn/page.tsx',
        content: '<CrudWorkspace title="测试" actions={<Button variant="primary" size="sm">新建</Button>}><div /></CrudWorkspace>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/bad-tree-btn/page.tsx',
        content: '<TreeTableShell title="测试" treeNodes={[]} selectedTreeId="1" onSelectTreeNode={() => {}} meta={{ entity: "t", surface: "page" }} actions={<Button size="sm">新建</Button>}><div /></TreeTableShell>'
      }
    ]
  });

  const probeGateP7Good = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: `${validTable}; <Button variant="default" data-slot="faceted-filter">状态</Button><Button size="sm" onClick={() => table.previousPage()}>prev</Button>`,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/good-header-btn/page.tsx',
        content: '<PageHeader title="测试" actions={<Button variant="primary">新增</Button>} />'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/good-shell-btn/page.tsx',
        content: '<CrudWorkspace title="测试" actions={<Button variant="primary">新建</Button>}><div /></CrudWorkspace>'
      }
    ]
  });

  const probeGateP8Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    treeTableShellSrc: '<div className="flex flex-col gap-6 lg:flex-row"></div>',
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/bad-spacing/page.tsx',
        content: '<div className="space-y-4"><PageHeader title="测试" /><KpiRow items={[]} /></div>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/partner/verify-records/page.tsx',
        content: '<Card title="模拟扫码核验台"><div /></Card>'
      }
    ]
  });

  const probeGateP8Good = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    treeTableShellSrc: '<div className="flex flex-col gap-[var(--layout-gap)] lg:flex-row"></div>',
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/good-spacing/page.tsx',
        content: '<div className="flex flex-col gap-[var(--layout-gap)]"><PageHeader className="mb-0" title="测试" /><KpiRow className="mb-0" items={[]} /></div>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/partner/verify-records/page.tsx',
        content: '<Card title="核验记录"><div /></Card>'
      }
    ]
  });

  const probeGateP9Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: `${validTable}\nexport function CrudWorkspace({ filters, children }) { return <div>{filters && (<div className="mb-4 rounded-[8px] border">{filters}</div>)}{children}</div>; }`,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    treeTableShellSrc: 'export function TreeTableShell({ filters, children }) { return <div>{filters && (<div className="rounded-[8px] border">{filters}</div>)}{children}</div>; }',
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/org/page.tsx',
        content: '<TreeTableShell kpis={[{ label: "总数", value: 1 }]} />'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/users/page.tsx',
        content: '<CrudWorkspace kpis={[{ label: "总数", value: 1 }]} />'
      }
    ]
  });

  const probeGateP9Good = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: `${validTable}\nexport function CrudWorkspace({ filters, children }) { return <TableFilterSlotProvider filters={filters}>{children}</TableFilterSlotProvider>; }`,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    treeTableShellSrc: 'export function TreeTableShell({ filters, children }) { return <TableFilterSlotProvider filters={filters}>{children}</TableFilterSlotProvider>; }',
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/org/page.tsx',
        content: '<TreeTableShell title="组织架构" />'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/users/page.tsx',
        content: '<CrudWorkspace title="用户管理" />'
      }
    ]
  });

  const probeGateP10Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: [
      "import { Button as SdkButton } from '@ui-sdk/react/button';",
      'export function PageHeader() { return <div className="min-h-[var(--control-height)] mb-[var(--layout-gap)]" />; }',
      'export function KpiRow() { return <div className="grid mb-4" />; }',
      'export function Drawer() { return <div onClick={onClose}><div onClick={(e) => e.stopPropagation()} /></div>; }'
    ].join('\n'),
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/agent-chat/page.tsx',
        content: '<div><PageHeader title="智能对话" /></div>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/dashboard-workbench/page.tsx',
        content: '<div><PageHeader title="工作台" /></div>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/app-workbench/page.tsx',
        content: '<div><PageHeader title="工作台" /></div>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/bad-space-y/page.tsx',
        content: 'export default function P() { return (<div className="space-y-4"><PageHeader title="标题" /></div>); }'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/bad-icon-mb0/page.tsx',
        content: "import { Plus } from 'lucide-react'; export default function P() { return <Plus className=\"h-4 w-4 mb-0\" />; }"
      }
    ]
  });

  const probeGateP10Good = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: [
      "import { Button as SdkButton } from '@ui-sdk/react/button';",
      'export function PageHeader() { return <div className="min-h-[var(--control-height)]" />; }',
      'export function KpiRow() { return <div className="grid gap-[var(--layout-gap)]" />; }',
      'export function Drawer() { return <div onClick={onClose}><div onClick={(e) => e.stopPropagation()} /></div>; }'
    ].join('\n'),
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/agent-chat/page.tsx',
        content: '<div className="flex h-full overflow-hidden"><div>聊天区</div></div>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/dashboard-workbench/page.tsx',
        content: '<div className="flex flex-col gap-[var(--layout-gap)]"><div>看板</div></div>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/app-workbench/page.tsx',
        content: '<div className="flex flex-col gap-[var(--layout-gap)]"><div>应用启动器</div></div>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/good-layout-gap/page.tsx',
        content: "import { Plus } from 'lucide-react'; export default function P() { return (<div className=\"flex flex-col gap-[var(--layout-gap)]\"><PageHeader title=\"标题\" actions={<Plus className=\"h-4 w-4\" />} /><KpiRow items={[]} /></div>); }"
      }
    ]
  });

  const probeSidebarSearchBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: `${validAdminShell}<input placeholder="快速搜索菜单" />`
  });

  const probeGateQBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    contractMenus: [
      { id: 'm1', name: '旧菜单名', path: '/templates/sample-menu', terminal: 'PC' }
    ],
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/sample-menu/page.tsx',
        content: '<PageHeader title="新页面标题" />'
      }
    ]
  });

  const probeGateQGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    contractMenus: [
      { id: 'm1', name: '新页面标题', path: '/templates/sample-menu', terminal: 'PC' }
    ],
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/sample-menu/page.tsx',
        content: '<PageHeader title="新页面标题" />'
      }
    ]
  });

  const caughtSubtable = probeDrawerSubtable.some((e) => e.includes('EditableSubTable') && e.includes('HARD GATE'));
  const caughtNestedSubtable = probeNestedDrawerSubtable.some((e) => e.includes('BadOrderEditor.tsx') && e.includes('HARD GATE'));
  const allowedSiblingSubtable = probeSiblingDrawerSubtableGood.length === 0;
  const caught7Inputs = probeDrawer7Inputs.some((e) => e.includes('7 controls (max 6)'));
  const caughtDynamic = probeDynamicRoute.some((e) => e.includes('Dynamic route segment banned'));
  const caughtFooterLeft = probeFooterLeft.some((e) => e.includes('footerLeft'));
  const caughtPageHeaderHeight = probePageHeaderHeight.some((e) => e.includes('min-h-[var(--control-height)]'));
  const caughtDrawerBackdrop = probeDrawerBackdrop.some((e) => e.includes('stopPropagation'));
  const caughtBlueprintWorkflow = probeBlueprintWrite.some((e) => e.includes('detail-workflow') && e.includes('推进节点'));
  const caughtBlueprintSplit = probeBlueprintWrite.some((e) => e.includes('split-pane') && e.includes('handleToggleStatus'));
  const caughtDetailTruncate = probeDetailTruncate.some((e) => e.includes('truncate on item.value'));
  const caughtDirectAdminReact = probeDirectAdminSdk.some((e) => e.includes('orders/page.tsx') && e.includes('direct @ui-sdk import banned'));
  const caughtDirectAdminCore = probeDirectAdminSdk.some((e) => e.includes('users/page.tsx') && e.includes('direct @ui-sdk import banned'));
  const caughtWallboardSdk = probeWallboardSdk.some((e) => e.includes('banned in wallboard'));
  const caughtGateM1Config = probeGateMBad.some((e) => e.includes('Gate M1') && e.includes('components.json'));
  const caughtGateM1Sdk = probeGateMBad.some((e) => e.includes('Gate M1 No @ui-sdk') && e.includes('package.json'));
  const caughtGateM1Import = probeGateMBad.some((e) => e.includes('Gate M1 No @ui-sdk') && e.includes('bad.tsx'));
  const caughtGateM2Atom = probeGateMBad.some((e) => e.includes('Gate M2 Official shadcn/ui Atoms') && e.includes('table.tsx'));
  const caughtGateM3Token = probeGateMBad.some((e) => e.includes('Gate M3 AntD v5/v6 Token Bridge'));
  const allowedGateMGood = probeGateMGood.length === 0;
  const caughtCalendarViewBad = probeCalendarViewBad.some((e) => e.includes('calendar-view-btn'));
  const allowedCalendarViewGood = probeCalendarViewGood.length === 0;
  const caughtSubtitle = probeV7RulesBad.some((e) => e.includes('subtitle= prop banned'));
  const caughtNestedCard = probeV7RulesBad.some((e) => e.includes('Nested <Card> inside <Card>'));
  const caughtShadowGradient = probeV7RulesBad.some((e) => e.includes('shadow-lg/shadow-xl/bg-gradient-'));
  const caughtDetailProcessBtn = probeV7RulesBad.some((e) => e.includes('详情处理'));
  const caughtAdminShellScroll = probeV7RulesBad.some((e) => e.includes('AdminShell.tsx must use h-screen and overflow-hidden'));
  const caughtFormBackArrow = probeV7RulesBad.some((e) => e.includes('FormPageShell.tsx must include minimal left-arrow'));
  const caughtDetailBackArrow = probeV7RulesBad.some((e) => e.includes('AdvancedDetailShell.tsx must include minimal left-arrow'));
  const allowedMetadataGood = probeMetadataGood.length === 0;
  const caughtGateAUsers = probeGateABad.some((e) => e.includes('Gate A') && e.includes('/users'));
  const caughtGateAOrg = probeGateABad.some((e) => e.includes('Gate A') && e.includes('/org'));
  const caughtGateBDetail = probeGateBBad.some((e) => e.includes('Gate B') && e.includes('AdvancedDetailShell'));
  const caughtGateBEdit = probeGateBBad.some((e) => e.includes('Gate B') && e.includes('edit-identity-bar'));
  const caughtGateCKanban = probeGateCBad.some((e) => e.includes('Gate C') && e.includes('kanban/page.tsx'));
  const caughtGateCGantt = probeGateCBad.some((e) => e.includes('Gate C') && e.includes('gantt/page.tsx'));
  const caughtGateCCalendar = probeGateCBad.some((e) => e.includes('Gate C') && e.includes('calendar/page.tsx'));
  const caughtGateCTimeline = probeGateCBad.some((e) => e.includes('Gate C') && e.includes('timeline/page.tsx'));
  const allowedV9Good = probeV9Good.length === 0;
  const caughtGateDCode = probeGateDBad.some((e) => e.includes('Gate D') && e.includes('核销码'));
  const caughtGateDLink = probeGateDBad.some((e) => e.includes('Gate D') && e.includes('核销链接'));
  const caughtGateEKpi = probeGateEBad.some((e) => e.includes('Gate E') && e.includes('DomainCrudPage.tsx'));
  const caughtGateFCollapse = probeGateFBad.some((e) => e.includes('Gate F') && e.includes('sidebar-collapse-toggle'));
  const caughtGateFBreadcrumbs = probeGateFBad.some((e) => e.includes('Gate F') && e.includes('header-breadcrumbs'));
  const caughtGateFTabs = probeGateFBad.some((e) => e.includes('Gate F') && e.includes('multi-tab-bar'));
  const caughtGateFPalette = probeGateFBad.some((e) => e.includes('Gate F') && e.includes('command-palette-trigger'));
  const caughtGateFQaEntryBan = probeGateFBad.some((e) => e.includes('Gate F') && e.includes('must NOT contain qa-review-entry'));
  const caughtGateFQaHtml = probeGateFBad.some((e) => e.includes('Gate F') && e.includes('qa-review.html'));
  const caughtGateGTrigger = probeGateGBad.some((e) => e.includes('Gate G') && e.includes('theme-switcher-trigger'));
  const caughtGateGToggle = probeGateGBad.some((e) => e.includes('Gate G') && e.includes('theme-mode-toggle'));
  const caughtGateGDark = probeGateGBad.some((e) => e.includes('Gate G') && e.includes('[data-theme="dark"]'));
  const caughtGateGHex = probeGateGBad.some((e) => e.includes('Gate G') && e.includes('#722ed1'));
  const caughtGateHColumnPicker = probeGateHColumnPickerBad.some((e) => e.includes('Gate H') && e.includes('列设置'));
  const caughtGateHRowAction = probeGateHRowActionBad.some((e) => e.includes('Gate H') && e.includes('org/page.tsx'));
  const allowedGateHRowActionGood = probeGateHRowActionGood.length === 0;
  const caughtGateIWizard = probeGateIBad.some((e) => e.includes('Gate I') && e.includes('StepWizardShell.tsx'));
  const caughtGateIChartPad = probeGateIBad.some((e) => e.includes('Gate I') && e.includes('padLeft = 64'));
  const caughtGateIChartWidth = probeGateIBad.some((e) => e.includes('Gate I') && e.includes('missing w-full'));
  const allowedGateIGood = probeGateIGood.length === 0;
  const caughtGateJ1Dot = probeGateJ1Bad.some((e) => e.includes('Gate J1') && e.includes('data-status-badge="dot"'));
  const caughtGateJ1Pill = probeGateJ1Bad.some((e) => e.includes('Gate J1') && e.includes('bg-emerald-50'));
  const caughtGateJ2Default = probeGateJ2Bad.some((e) => e.includes('Gate J2') && e.includes('DEFAULT_EXPANDED_GROUPS'));
  const caughtGateJ2Slice = probeGateJ2Bad.some((e) => e.includes('Gate J2') && e.includes('.slice(0, 1)'));
  const caughtGateJ2Logo = probeGateJ2Bad.some((e) => e.includes('Gate J2') && e.includes('data-brand-logo="icon"'));
  const caughtGateJ2Group = probeGateJ2Bad.some((e) => e.includes('Gate J2') && e.includes('data-sidebar-group'));
  const caughtGateJ3Pc = probeGateJ3Bad.some((e) => e.includes('Gate J3') && e.includes('pc-admin/public/favicon.svg'));
  const caughtGateJ3H5 = probeGateJ3Bad.some((e) => e.includes('Gate J3') && e.includes('h5-mobile/public/favicon.svg'));
  const allowedGateJGood = probeGateJGood.length === 0;
  const caughtGateK1Emerald = probeGateK1Bad.some((e) => e.includes('Gate K1') && e.includes('bg-emerald-'));
  const caughtGateK1Theme = probeGateK1Bad.some((e) => e.includes('Gate K1') && e.includes('var(--brand-primary)'));
  const caughtGateK2Nav = probeGateK2Bad.some((e) => e.includes('Gate K2') && e.includes('scrollbar-none') && e.includes('AdminShell.tsx'));
  const caughtGateK2Css = probeGateK2Bad.some((e) => e.includes('Gate K2') && e.includes('globals.css'));
  const caughtGateK3Box = probeGateK3Bad.some((e) => e.includes('Gate K3') && e.includes('ResponsiveChartBox.tsx'));
  const caughtGateK3Import = probeGateK3Bad.some((e) => e.includes('Gate K3') && e.includes('must import ResponsiveChartBox'));
  const caughtGateK3Aspect = probeGateK3Bad.some((e) => e.includes('Gate K3') && e.includes('preserveAspectRatio'));
  const caughtGateK3MaxH = probeGateK3Bad.some((e) => e.includes('Gate K3') && e.includes('max-h-['));
  const allowedGateKGood = probeGateKGood.length === 0;
  const caughtGateL1Color = probeGateL1Bad.some((e) => e.includes('Gate L1') && e.includes('bg-emerald-'));
  const caughtGateL1Var = probeGateL1Bad.some((e) => e.includes('Gate L1') && e.includes('var(--brand-primary)'));
  const caughtGateL2Editor = probeGateL2Bad.some((e) => e.includes('Gate L2') && e.includes('data-richtext-editor'));
  const caughtGateL2Batch = probeGateL2Bad.some((e) => e.includes('Gate L2') && e.includes('selectable'));
  const caughtGateL3Spinner = probeGateL3Bad.some((e) => e.includes('Gate L3') && e.includes('data-loading-spinner'));
  const caughtGateL3Skeleton = probeGateL3Bad.some((e) => e.includes('Gate L3') && e.includes('data-skeleton'));
  const caughtGateL3Button = probeGateL3Bad.some((e) => e.includes('Gate L3') && e.includes('loading prop'));
  const allowedGateLGood = probeGateLGood.length === 0;
  const caughtGateNBad = probeGateNBad.some((e) => e.includes('Gate N') && e.includes('.bg-emerald-50'));
  const allowedGateNGood = probeGateNGood.length === 0;
  const caughtGateO1Dep = probeGateOBad.some((e) => e.includes('Gate O1') && e.includes('@tanstack/react-table'));
  const caughtGateO2Hook = probeGateOBad.some((e) => e.includes('Gate O2') && e.includes('useReactTable'));
  const caughtGateO2NativeCheckbox = probeGateOBad.some((e) => e.includes('Gate O2') && e.includes('type="checkbox"'));
  const allowedGateOGood = probeGateOGood.length === 0;
  const caughtGateP1Sparkles = probeGatePBad.some((e) => e.includes('Gate P1') && e.includes('Sparkles'));
  const caughtGateP2Ping = probeGatePBad.some((e) => e.includes('Gate P2') && e.includes('animate-ping') || (e.includes('Gate P2') && e.includes('bad-craft')));
  const caughtGateP3Submit = probeGatePBad.some((e) => e.includes('Gate P3') && e.includes('>提交<'));
  const caughtGateP4Border = probeGatePBad.some((e) => e.includes('Gate P4') && e.includes('border-l-2'));
  const allowedGatePGood = probeGatePGood.length === 0;
  const caughtGateP7Toolbar = probeGateP7Bad.some((e) => e.includes('Gate P7') && e.includes('faceted-filter'));
  const caughtGateP7PageHeader = probeGateP7Bad.some((e) => e.includes('Gate P7') && e.includes('bad-header-btn'));
  const caughtGateP7Crud = probeGateP7Bad.some((e) => e.includes('Gate P7') && e.includes('bad-shell-btn'));
  const caughtGateP7Tree = probeGateP7Bad.some((e) => e.includes('Gate P7') && e.includes('bad-tree-btn'));
  const allowedGateP7Good = probeGateP7Good.length === 0;
  const caughtGateP8TreeGap = probeGateP8Bad.some((e) => e.includes('Gate P8') && e.includes('gap-6'));
  const caughtGateP8Spacing = probeGateP8Bad.some((e) => e.includes('Gate P8') && e.includes('bad-spacing'));
  const caughtGateP8VerifyBench = probeGateP8Bad.some((e) => e.includes('Gate P8') && e.includes('verify-records'));
  const allowedGateP8Good = probeGateP8Good.length === 0;
  const caughtGateP9CrudSlot = probeGateP9Bad.some((e) => e.includes('Gate P9') && e.includes('CrudWorkspace') && e.includes('TableFilterSlotProvider'));
  const caughtGateP9CrudCard = probeGateP9Bad.some((e) => e.includes('Gate P9') && e.includes('CrudWorkspace') && e.includes('outer filter card'));
  const caughtGateP9TreeSlot = probeGateP9Bad.some((e) => e.includes('Gate P9') && e.includes('TreeTableShell') && e.includes('TableFilterSlotProvider'));
  const caughtGateP9TreeCard = probeGateP9Bad.some((e) => e.includes('Gate P9') && e.includes('TreeTableShell') && e.includes('outer filter card'));
  const caughtGateP9OrgKpi = probeGateP9Bad.some((e) => e.includes('Gate P9') && e.includes('org/page.tsx'));
  const caughtGateP9UsersKpi = probeGateP9Bad.some((e) => e.includes('Gate P9') && e.includes('users/page.tsx'));
  const allowedGateP9Good = probeGateP9Good.length === 0;
  const caughtGateP10Split = probeGateP10Bad.some((e) => e.includes('Gate P10a') && e.includes('agent-chat/page.tsx'));
  const caughtGateP10Workbench = probeGateP10Bad.some((e) => e.includes('Gate P10a') && e.includes('dashboard-workbench/page.tsx'));
  const caughtGateP10PrimPh = probeGateP10Bad.some((e) => e.includes('Gate P10b') && e.includes('PageHeader in primitives.tsx'));
  const caughtGateP10PrimKpi = probeGateP10Bad.some((e) => e.includes('Gate P10b') && e.includes('KpiRow in primitives.tsx'));
  const caughtGateP10SpaceY = probeGateP10Bad.some((e) => e.includes('Gate P10b') && e.includes('bad-space-y'));
  const caughtGateP10IconMb0 = probeGateP10Bad.some((e) => e.includes('Gate P10b') && e.includes('bad-icon-mb0'));
  const allowedGateP10Good = probeGateP10Good.length === 0;
  const caughtSidebarSearchBan = probeSidebarSearchBad.some((e) => e.includes('快速搜索菜单'));
  const caughtGateQBad = probeGateQBad.some((e) => e.includes('Gate Q') && e.includes('MENU_PAGE_TITLE_PARITY'));
  const allowedGateQGood = probeGateQGood.length === 0;
  const probeGateP11Bad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    domainMasterDetailPageSrc: 'export function DomainMasterDetailPage() { return <FormPageShell errorBanner={<div>always</div>} />; }',
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/bad-pill/page.tsx',
        content: 'export default function P() { return <button onClick={() => setPriorityFilter("高")} className="rounded-full border px-2">高</button>; }'
      }
    ]
  });
  const probeGateP11Good = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: validAdminShell,
    domainMasterDetailPageSrc: 'export function DomainMasterDetailPage() { const hasBanner = false; return <><AdvancedDetailShell /><div data-slot="edit-identity-bar" /><FormPageShell errorBanner={hasBanner ? <div>banner</div> : undefined} /></>; }',
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/good-seg/page.tsx',
        content: 'export default function P() { return <SegmentedFilter value="a" onChange={() => {}} options={[]} />; }'
      }
    ]
  });
  const caughtGateP11Pill = probeGateP11Bad.some((e) => e.includes('Gate P11a') && e.includes('bad-pill'));
  const caughtGateP11Banner = probeGateP11Bad.some((e) => e.includes('Gate P11b') && e.includes('DomainMasterDetailPage'));
  const allowedGateP11Good = probeGateP11Good.length === 0;

  const probeGateP12RedlinesBad = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: `${validAdminShell} const [layoutDensity] = useState<LayoutDensity>('compact');`,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
        content: 'export default function P() { return <div data-page-role="business"><DataTable /><form><input /></form></div>; }'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/kitchen/page.tsx',
        content: 'export default function P() { return <div data-page-role="business"><div>动态分锅引擎实时计算</div><DataTable /><DataTable /></div>; }'
      }
    ]
  });
  const probeGateP12RedlinesGood = checkPcHygiene({
    globalsCss: validTokens,
    dataTableSrc: validTable,
    primitivesSrc: validPrimitives,
    advancedDetailShellSrc: validDetailShell,
    formPageShellSrc: validFormShell,
    adminShellSrc: `${validAdminShell} const [layoutDensity] = useState<LayoutDensity>('standard');`,
    pageFiles: [
      {
        path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
        content: 'export default function P() { const mode = "list"; return <div data-page-role="business">{mode === "list" ? <DataTable /> : <form />}</div>; }'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/kitchen/page.tsx',
        content: 'export default function P() { return <div data-page-role="business"><Tabs><TabsContent value="a"><DataTable /></TabsContent><TabsContent value="b"><DataTable /></TabsContent></Tabs></div>; }'
      }
    ]
  });
  const caughtGateP10ListFirst = probeGateP12RedlinesBad.some((e) => e.includes('Gate P10 List-First') && e.includes('orders/page.tsx'));
  const caughtGateP11DualList = probeGateP12RedlinesBad.some((e) => e.includes('Gate P11 Zero Un-Tabbed Dual Lists') && e.includes('kitchen/page.tsx'));
  const caughtGateP12Slop = probeGateP12RedlinesBad.some((e) => e.includes('Gate P12 Zero Semantic Explainer Slop Banner') && e.includes('动态分锅引擎'));
  const caughtGateP12Density = probeGateP12RedlinesBad.some((e) => e.includes('Gate P12 Standard Spacing Default'));
  const allowedGateP12Good = probeGateP12RedlinesGood.length === 0;

  if (
    baseErrs.length < 3 ||
    !caughtSubtable ||
    !caughtNestedSubtable ||
    !allowedSiblingSubtable ||
    !caught7Inputs ||
    !caughtDynamic ||
    !caughtFooterLeft ||
    !caughtPageHeaderHeight ||
    !caughtDrawerBackdrop ||
    !caughtBlueprintWorkflow ||
    !caughtBlueprintSplit ||
    !caughtDetailTruncate ||
    !caughtDirectAdminReact ||
    !caughtDirectAdminCore ||
    !caughtWallboardSdk ||
    !caughtGateM1Config ||
    !caughtGateM1Sdk ||
    !caughtGateM1Import ||
    !caughtGateM2Atom ||
    !caughtGateM3Token ||
    !allowedGateMGood ||
    !caughtCalendarViewBad ||
    !allowedCalendarViewGood ||
    !caughtSubtitle ||
    !caughtNestedCard ||
    !caughtShadowGradient ||
    !caughtDetailProcessBtn ||
    !caughtAdminShellScroll ||
    !caughtFormBackArrow ||
    !caughtDetailBackArrow ||
    !allowedMetadataGood ||
    !caughtGateAUsers ||
    !caughtGateAOrg ||
    !caughtGateBDetail ||
    !caughtGateBEdit ||
    !caughtGateCKanban ||
    !caughtGateCGantt ||
    !caughtGateCCalendar ||
    !caughtGateCTimeline ||
    !allowedV9Good ||
    !caughtGateDCode ||
    !caughtGateDLink ||
    !caughtGateEKpi ||
    !caughtGateFCollapse ||
    !caughtGateFBreadcrumbs ||
    !caughtGateFTabs ||
    !caughtGateFPalette ||
    !caughtGateFQaEntryBan ||
    !caughtGateFQaHtml ||
    !caughtGateGTrigger ||
    !caughtGateGToggle ||
    !caughtGateGDark ||
    !caughtGateGHex ||
    !caughtGateHColumnPicker ||
    !caughtGateHRowAction ||
    !allowedGateHRowActionGood ||
    !caughtGateIWizard ||
    !caughtGateIChartPad ||
    !caughtGateIChartWidth ||
    !allowedGateIGood ||
    !caughtGateJ1Dot ||
    !caughtGateJ1Pill ||
    !caughtGateJ2Default ||
    !caughtGateJ2Slice ||
    !caughtGateJ2Logo ||
    !caughtGateJ2Group ||
    !caughtGateJ3Pc ||
    !caughtGateJ3H5 ||
    !allowedGateJGood ||
    !caughtGateK1Emerald ||
    !caughtGateK1Theme ||
    !caughtGateK2Nav ||
    !caughtGateK2Css ||
    !caughtGateK3Box ||
    !caughtGateK3Import ||
    !caughtGateK3Aspect ||
    !caughtGateK3MaxH ||
    !allowedGateKGood ||
    !caughtGateL1Color ||
    !caughtGateL1Var ||
    !caughtGateL2Editor ||
    !caughtGateL2Batch ||
    !caughtGateL3Spinner ||
    !caughtGateL3Skeleton ||
    !caughtGateL3Button ||
    !allowedGateLGood ||
    !caughtGateNBad ||
    !allowedGateNGood ||
    !caughtGateO1Dep ||
    !caughtGateO2Hook ||
    !caughtGateO2NativeCheckbox ||
    !allowedGateOGood ||
    !caughtGateP1Sparkles ||
    !caughtGateP2Ping ||
    !caughtGateP3Submit ||
    !caughtGateP4Border ||
    !allowedGatePGood ||
    !caughtGateP7Toolbar ||
    !caughtGateP7PageHeader ||
    !caughtGateP7Crud ||
    !caughtGateP7Tree ||
    !allowedGateP7Good ||
    !caughtGateP8TreeGap ||
    !caughtGateP8Spacing ||
    !caughtGateP8VerifyBench ||
    !allowedGateP8Good ||
    !caughtGateP9CrudSlot ||
    !caughtGateP9CrudCard ||
    !caughtGateP9TreeSlot ||
    !caughtGateP9TreeCard ||
    !caughtGateP9OrgKpi ||
    !caughtGateP9UsersKpi ||
    !allowedGateP9Good ||
    !caughtGateP10Split ||
    !caughtGateP10Workbench ||
    !caughtGateP10PrimPh ||
    !caughtGateP10PrimKpi ||
    !caughtGateP10SpaceY ||
    !caughtGateP10IconMb0 ||
    !allowedGateP10Good ||
    !caughtSidebarSearchBan ||
    !caughtGateQBad ||
    !allowedGateQGood ||
    !caughtGateP11Pill ||
    !caughtGateP11Banner ||
    !allowedGateP11Good ||
    !caughtGateP10ListFirst ||
    !caughtGateP11DualList ||
    !caughtGateP12Slop ||
    !caughtGateP12Density ||
    !allowedGateP12Good
  ) {
    console.error('SELF-TEST FAILED: verify-pc-ui-hygiene missed injected violations', {
      baseCount: baseErrs.length,
      caughtGateO1Dep,
      caughtGateO2Hook,
      caughtGateO2NativeCheckbox,
      allowedGateOGood,
      caughtGateNBad,
      allowedGateNGood,
      caughtGateP1Sparkles,
      caughtGateP2Ping,
      caughtGateP3Submit,
      caughtGateP4Border,
      allowedGatePGood,
      caughtGateP7Toolbar,
      caughtGateP7PageHeader,
      caughtGateP7Crud,
      caughtGateP7Tree,
      allowedGateP7Good,
      caughtGateP8TreeGap,
      caughtGateP8Spacing,
      caughtGateP8VerifyBench,
      allowedGateP8Good,
      caughtGateP9CrudSlot,
      caughtGateP9CrudCard,
      caughtGateP9TreeSlot,
      caughtGateP9TreeCard,
      caughtGateP9OrgKpi,
      caughtGateP9UsersKpi,
      allowedGateP9Good,
      caughtGateP10Split,
      caughtGateP10Workbench,
      caughtGateP10PrimPh,
      caughtGateP10PrimKpi,
      caughtGateP10SpaceY,
      caughtGateP10IconMb0,
      allowedGateP10Good,
      caughtSidebarSearchBan,
      caughtGateQBad,
      allowedGateQGood,
      caughtGateP11Pill,
      caughtGateP11Banner,
      allowedGateP11Good,
      caughtGateP10ListFirst,
      caughtGateP11DualList,
      caughtGateP12Slop,
      caughtGateP12Density,
      allowedGateP12Good
    });
    process.exit(1);
  }
  console.log('SELF-TEST PASSED: verify-pc-ui-hygiene caught Drawer+EditableSubTable AST violations, v8/v9/v10/v11/v13/v14/v15/v16/v17/v18/v19/v20 rules (Gates A-Q + P10 List-First / P11 Dual-List / P12 Slop+Density), calendar-view-btn, and shadcn/ui Encapsulation Wall');
  process.exit(0);
}

function resolvePcTargetRoot(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--target' && argv[i + 1]) {
      return path.resolve(process.cwd(), argv[i + 1]);
    }
  }
  return process.cwd();
}

function verifyZone0Lock(rootDir) {
  const lockPath = path.join(rootDir, 'zone0-lock.json');
  if (!fs.existsSync(lockPath)) {
    return { checked: 0, errors: [] };
  }
  const errors = [];
  let lock;
  try {
    lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  } catch (err) {
    return { checked: 0, errors: [`Zone-0 Lock: invalid JSON in zone0-lock.json (${err.message})`] };
  }
  const files = Array.isArray(lock?.files) ? lock.files : [];
  if (files.length === 0) {
    return { checked: 0, errors: ['Zone-0 Lock: zone0-lock.json has empty files[]'] };
  }
  for (const item of files) {
    if (!item || typeof item.path !== 'string' || typeof item.sha256 !== 'string') {
      errors.push('Zone-0 Lock: entry missing path or sha256');
      continue;
    }
    const abs = path.join(rootDir, item.path);
    if (!fs.existsSync(abs)) {
      errors.push(`Zone-0 Lock: missing locked file ${item.path}`);
      continue;
    }
    const actual = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
    if (actual !== item.sha256) {
      errors.push(`Zone-0 Lock: SHA-256 mismatch for ${item.path}`);
    }
  }
  return { checked: files.length, errors };
}

const root = resolvePcTargetRoot(process.argv.slice(2));
if (!fs.existsSync(path.join(root, 'apps/pc-admin'))) {
  console.error(`PC HYGIENE VIOLATION: target missing physical apps/pc-admin skeleton: ${root}`);
  process.exit(1);
}
const zone0Check = verifyZone0Lock(root);

const pageFiles = collectPageFiles(path.join(root, 'apps/pc-admin/src/app/(admin)'));
const adminTsxFiles = collectTsxFiles(path.join(root, 'apps/pc-admin/src/app/(admin)'));
const pcSrcTsxFiles = collectTsxFiles(path.join(root, 'apps/pc-admin/src'));
const wallboardFiles = collectTsxFiles(path.join(root, 'apps/pc-admin/src/app/(wallboard)'));
const allAppTsFiles = collectTsAndTsxFiles(path.join(root, 'apps'));
const dynamicDirs = collectDynamicRouteDirs(path.join(root, 'apps/pc-admin/src/app'), root);
const calendarViewPath = path.join(root, 'apps/pc-admin/src/components/archetypes/CalendarMonthDayView.tsx');
const formPageShellPath = path.join(root, 'apps/pc-admin/src/components/archetypes/FormPageShell.tsx');
const treeTableShellPath = path.join(root, 'apps/pc-admin/src/components/archetypes/TreeTableShell.tsx');
const adminShellPath = path.join(root, 'apps/pc-admin/src/components/AdminShell.tsx');
const stepWizardShellPath = path.join(root, 'apps/pc-admin/src/components/archetypes/StepWizardShell.tsx');
const qaReviewHtmlPath = path.join(root, 'apps/pc-admin/public/qa-review.html');
const pcFaviconPath = path.join(root, 'apps/pc-admin/public/favicon.svg');
const h5FaviconPath = path.join(root, 'apps/h5-mobile/public/favicon.svg');
const domainMasterDetailPagePath = path.join(root, 'apps/pc-admin/src/components/archetypes/DomainMasterDetailPage.tsx');
const responsiveChartBoxPath = path.join(root, 'apps/pc-admin/src/components/ui/ResponsiveChartBox.tsx');
const richTextEditorPath = path.join(root, 'apps/pc-admin/src/components/ui/RichTextEditor.tsx');
const componentsJsonPath = path.join(root, 'apps/pc-admin/components.json');
const utilsTsPath = path.join(root, 'apps/pc-admin/src/lib/utils.ts');
const pcPackageJsonPath = path.join(root, 'apps/pc-admin/package.json');
const contractJsonPath = path.join(root, 'contracts/dual-end-contract.json');
const contractMenus = fs.existsSync(contractJsonPath)
  ? JSON.parse(fs.readFileSync(contractJsonPath, 'utf8')).menus || []
  : [];
const shadcnUiDir = path.join(root, 'apps/pc-admin/src/components/ui');
const shadcnUiFiles = {};
if (fs.existsSync(shadcnUiDir)) {
  for (const entry of fs.readdirSync(shadcnUiDir)) {
    if (entry.endsWith('.tsx')) {
      shadcnUiFiles[entry] = fs.readFileSync(path.join(shadcnUiDir, entry), 'utf8');
    }
  }
}

const globalsCssPath = path.join(root, 'apps/pc-admin/src/app/globals.css');
const dataTablePath = path.join(root, 'apps/pc-admin/src/components/ui/DataTable.tsx');
const primitivesPath = path.join(root, 'apps/pc-admin/src/components/ui/primitives.tsx');
const advancedDetailShellPath = path.join(root, 'apps/pc-admin/src/components/archetypes/AdvancedDetailShell.tsx');

const errors = checkPcHygiene({
  globalsCss: fs.existsSync(globalsCssPath) ? fs.readFileSync(globalsCssPath, 'utf8') : '',
  dataTableSrc: fs.existsSync(dataTablePath) ? fs.readFileSync(dataTablePath, 'utf8') : '',
  primitivesSrc: fs.existsSync(primitivesPath) ? fs.readFileSync(primitivesPath, 'utf8') : '',
  advancedDetailShellSrc: fs.existsSync(advancedDetailShellPath)
    ? fs.readFileSync(advancedDetailShellPath, 'utf8')
    : '',
  treeTableShellSrc: fs.existsSync(treeTableShellPath) ? fs.readFileSync(treeTableShellPath, 'utf8') : '',
  formPageShellSrc: fs.existsSync(formPageShellPath) ? fs.readFileSync(formPageShellPath, 'utf8') : '',
  adminShellSrc: fs.existsSync(adminShellPath) ? fs.readFileSync(adminShellPath, 'utf8') : '',
  stepWizardShellSrc: fs.existsSync(stepWizardShellPath) ? fs.readFileSync(stepWizardShellPath, 'utf8') : '',
  qaReviewHtmlExists: fs.existsSync(qaReviewHtmlPath),
  pcFaviconSvg: fs.existsSync(pcFaviconPath) ? fs.readFileSync(pcFaviconPath, 'utf8') : '',
  h5FaviconSvg: fs.existsSync(h5FaviconPath) ? fs.readFileSync(h5FaviconPath, 'utf8') : '',
  calendarViewSrc: fs.existsSync(calendarViewPath) ? fs.readFileSync(calendarViewPath, 'utf8') : '',
  domainMasterDetailPageSrc: fs.existsSync(domainMasterDetailPagePath)
    ? fs.readFileSync(domainMasterDetailPagePath, 'utf8')
    : '',
  responsiveChartBoxSrc: fs.existsSync(responsiveChartBoxPath)
    ? fs.readFileSync(responsiveChartBoxPath, 'utf8')
    : '',
  richTextEditorSrc: fs.existsSync(richTextEditorPath)
    ? fs.readFileSync(richTextEditorPath, 'utf8')
    : '',
  pageFiles,
  adminTsxFiles,
  pcSrcTsxFiles,
  wallboardFiles,
  allAppTsFiles,
  componentsJsonExists: fs.existsSync(componentsJsonPath),
  utilsTsExists: fs.existsSync(utilsTsPath),
  pcPackageJson: fs.existsSync(pcPackageJsonPath) ? fs.readFileSync(pcPackageJsonPath, 'utf8') : '',
  shadcnUiFiles,
  contractMenus,
  isInstantiatedDemo: zone0Check.checked > 0
});

for (const dir of dynamicDirs) {
  errors.push(`Dynamic route directory banned: ${dir}`);
}
errors.push(...zone0Check.errors);

if (errors.length > 0) {
  errors.forEach((e) => console.error(`PC HYGIENE VIOLATION: ${e}`));
  process.exit(1);
}
const zone0Summary = zone0Check.checked > 0 ? `, zone0=${zone0Check.checked} locked` : '';
console.log(`PASS verify-pc-ui-hygiene (target=${root}, AntD v5/v6 32px/14px/8px, official shadcn/ui, DataTable, Gates A-Q + P10-P12, ${pageFiles.length} pages clean${zone0Summary})`);
