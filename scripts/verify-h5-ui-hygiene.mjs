import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const BANNED_UI_LIBS = [
  'antd-mobile',
  'antd',
  'tdesign-mobile-react',
  '@nutui',
  'konsta'
];

const BANNED_STYLE_KEYS = new Set([
  'color',
  'backgroundColor',
  'borderRadius',
  'boxShadow',
  'zIndex'
]);

const BANNED_TW_ARBITRARY = ['bg-[#', 'text-[#', 'rounded-[#', 'rounded-[', 'shadow-[', 'z-['];

function checkH1(contractObj) {
  const errors = [];
  const caps = contractObj?.capabilities;
  if (!Array.isArray(caps) || caps.length < 6) {
    errors.push('H1: contracts/dual-end-contract.json must define capabilities with at least 6 items');
  } else {
    caps.forEach((cap, idx) => {
      if (!cap?.id || !cap?.surfaces?.pc || !cap?.surfaces?.mobile) {
        errors.push(`H1: capabilities[${idx}] missing id or surfaces.pc / surfaces.mobile`);
      }
    });
  }
  const tabs = contractObj?.mobileWorkspace?.tabs;
  if (!Array.isArray(tabs) || tabs.length !== 4) {
    errors.push('H1: mobileWorkspace.tabs must define exactly 4 primary tabs');
  }
  return errors;
}

function checkH2(appText, componentFiles, overlayFiles) {
  const errors = [];
  const lineCount = appText.split(/\r?\n/).length;
  if (lineCount > 250) {
    errors.push(`H2: apps/h5-mobile/src/App.tsx must be <= 250 lines (got ${lineCount})`);
  }
  const required = ['DecisionCard.tsx', 'AgentActionCard.tsx', 'MobilePromptBar.tsx'];
  for (const name of required) {
    if (!componentFiles.includes(name)) {
      errors.push(`H2: missing apps/h5-mobile/src/components/mobile/${name}`);
    }
  }
  if (!overlayFiles.includes('MobileBottomSheet.tsx')) {
    errors.push('H2: missing apps/h5-mobile/src/components/mobile/overlays/MobileBottomSheet.tsx');
  }
  return errors;
}

function checkH3(cssText) {
  const errors = [];
  if (!cssText.includes('[data-theme="dark"]')) {
    errors.push('H3: apps/h5-mobile/src/index.css missing [data-theme="dark"] semantic tokens');
  }
  const brandMatches = cssText.match(/\[data-brand="[a-z]+"\]/g) || [];
  if (brandMatches.length < 5) {
    errors.push(`H3: apps/h5-mobile/src/index.css must define brand presets (found ${brandMatches.length})`);
  }
  return errors;
}

function checkH4(promptBarText) {
  const errors = [];
  if (!promptBarText.includes('onCompositionStart')) {
    errors.push('H4: MobilePromptBar.tsx missing onCompositionStart guard');
  }
  if (!promptBarText.includes('onCompositionEnd')) {
    errors.push('H4: MobilePromptBar.tsx missing onCompositionEnd guard');
  }
  if (!promptBarText.includes('isComposing')) {
    errors.push('H4: MobilePromptBar.tsx missing isComposing check');
  }
  return errors;
}

function checkH5(storeText) {
  const errors = [];
  if (!storeText.includes('resetAllData')) {
    errors.push('H5: h5Store.tsx missing resetAllData implementation');
  }
  if (!storeText.includes('submittingId') || !storeText.includes('submittingRef')) {
    errors.push('H5: h5Store.tsx missing idempotent submission lock (submittingId / submittingRef)');
  }
  return errors;
}

function checkH6(cssText) {
  const errors = [];
  if (!cssText.includes('@container mobile-app')) {
    errors.push('H6: apps/h5-mobile/src/index.css missing @container mobile-app rule');
  }
  if (!cssText.includes('--m-canvas')) {
    errors.push('H6: apps/h5-mobile/src/index.css missing --m-canvas token');
  }
  if (!cssText.includes('--m-surface-1')) {
    errors.push('H6: apps/h5-mobile/src/index.css missing --m-surface-1 token');
  }
  return errors;
}

function checkH7(devicePreviewText) {
  const errors = [];
  for (const token of ['device-slab', 'device-fold', 'ResizeObserver', 'mobile-overlay-root']) {
    if (!devicePreviewText.includes(token)) {
      errors.push(`H7: DevicePreview.tsx missing required token "${token}"`);
    }
  }
  return errors;
}

function checkH8(bottomSheetText, actionSheetText) {
  const errors = [];
  const checkFile = (name, text) => {
    if (text.includes('document.body')) {
      errors.push(`H8: ${name} must not portal into document.body`);
    }
    if (text.includes('fixed inset-0')) {
      errors.push(`H8: ${name} must not use fixed inset-0`);
    }
  };
  checkFile('MobileBottomSheet.tsx', bottomSheetText);
  checkFile('MobileActionSheet.tsx', actionSheetText);
  return errors;
}

function collectSourceFiles(dirPath, acc = []) {
  if (!fs.existsSync(dirPath)) {
    return acc;
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

function checkH9(pkgJson, sourceEntries) {
  const errors = [];
  const allDeps = {
    ...(pkgJson?.dependencies || {}),
    ...(pkgJson?.devDependencies || {})
  };
  for (const banned of BANNED_UI_LIBS) {
    for (const depName of Object.keys(allDeps)) {
      if (depName === banned || depName.startsWith(`${banned}/`)) {
        errors.push(`H9: banned UI library "${depName}" found in apps/h5-mobile/package.json`);
      }
    }
  }
  for (const { name, text } of sourceEntries) {
    const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, name.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (node) => {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const mod = node.moduleSpecifier.text;
        for (const banned of BANNED_UI_LIBS) {
          if (mod === banned || mod.startsWith(`${banned}/`)) {
            errors.push(`H9: banned UI import "${mod}" in ${name}`);
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  return errors;
}

function checkH10(targetEntries) {
  const errors = [];
  const bannedTags = new Set(['button', 'input', 'select', 'textarea']);
  for (const { name, text } of targetEntries) {
    const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (node) => {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const mod = node.moduleSpecifier.text;
        if (mod.startsWith('@radix-ui/')) {
          errors.push(`H10: ${name} must not import "${mod}" directly`);
        }
      }
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(sf);
        if (bannedTags.has(tag)) {
          errors.push(`H10: ${name} must not use raw <${tag}> element`);
        }
      }
      if (ts.isCallExpression(node)) {
        const callee = node.expression.getText(sf);
        if (callee === 'createPortal' || callee.endsWith('.createPortal')) {
          errors.push(`H10: ${name} must not call createPortal directly`);
        }
      }
      if (ts.isPropertyAccessExpression(node) && node.getText(sf) === 'document.body') {
        errors.push(`H10: ${name} must not reference document.body`);
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  return errors;
}

function checkH11(targetEntries, registryObj, rootDir) {
  const errors = [];
  for (const { name, text } of targetEntries) {
    const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (node) => {
      if (ts.isJsxAttribute(node) && node.name.getText(sf) === 'style' && node.initializer && ts.isJsxExpression(node.initializer)) {
        const expr = node.initializer.expression;
        if (expr && ts.isObjectLiteralExpression(expr)) {
          for (const prop of expr.properties) {
            if (ts.isPropertyAssignment(prop)) {
              const key = prop.name.getText(sf).replace(/['"]/g, '');
              if (BANNED_STYLE_KEYS.has(key)) {
                errors.push(`H11: ${name} has banned inline style override "${key}"`);
              }
            }
          }
        }
      }
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        const val = node.text;
        for (const token of BANNED_TW_ARBITRARY) {
          if (val.includes(token)) {
            errors.push(`H11: ${name} contains banned Tailwind arbitrary value "${token}"`);
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }

  if (
    !registryObj ||
    registryObj.frozenVersion !== '1.0.0' ||
    registryObj.wave1Frozen !== true ||
    registryObj.wave2Complete !== true ||
    !Array.isArray(registryObj.components)
  ) {
    errors.push('H11: contracts/mobile-ui-registry.json must have frozenVersion "1.0.0", wave1Frozen true, and wave2Complete true');
  } else {
    for (const item of registryObj.components) {
      const fullPath = path.join(rootDir, item.source || '');
      if (!item.source || !fs.existsSync(fullPath)) {
        errors.push(`H11: mobile-ui-registry source does not exist: ${item.source}`);
      }
    }
  }
  return errors;
}

function checkH12(devicePreviewText, deviceToolbarText, profileText) {
  const errors = [];
  if (devicePreviewText.includes('linear-gradient')) {
    errors.push('H12: DevicePreview.tsx must not contain linear-gradient');
  }
  for (const token of ['h5-reset-demo-data', 'h5-theme-dark', 'h5-brand-']) {
    if (!deviceToolbarText.includes(token)) {
      errors.push(`H12: DeviceToolbar.tsx missing required global control "${token}"`);
    }
  }
  for (const token of ['h5-theme-dark', 'h5-brand-']) {
    if (profileText.includes(token)) {
      errors.push(`H12: ProfileView.tsx must not render global stage control "${token}"`);
    }
  }
  return errors;
}

const BANNED_TILE_CONJUNCTIONS = ['与', '及', '和', '/', '、', '&'];

function checkH13(workspaceTilesText, registryObj, rootDir) {
  const errors = [];
  if (!workspaceTilesText) {
    errors.push('H13: missing apps/h5-mobile/src/components/mobile/workspaceTiles.ts');
    return errors;
  }
  const labelMatches = workspaceTilesText.matchAll(/label:\s*'([^']+)'/g);
  const labels = [];
  for (const match of labelMatches) {
    labels.push(match[1]);
  }
  if (labels.length === 0) {
    errors.push('H13: workspaceTiles.ts must define at least one tile label');
  }
  for (const label of labels) {
    if (label.length > 6) {
      errors.push(`H13: workspace tile label "${label}" exceeds 6 characters (${label.length})`);
    }
    for (const conj of BANNED_TILE_CONJUNCTIONS) {
      if (label.includes(conj)) {
        errors.push(`H13: workspace tile label "${label}" contains banned conjunction "${conj}"`);
      }
    }
  }
  if (!registryObj || registryObj.wave3Complete !== true || !Array.isArray(registryObj.components)) {
    errors.push('H13: contracts/mobile-ui-registry.json must set wave3Complete true');
  } else {
    const archetypeItems = registryObj.components.filter((c) => c.category === 'archetype');
    if (archetypeItems.length < 10) {
      errors.push(`H13: mobile-ui-registry.json must register >= 10 archetype components (found ${archetypeItems.length})`);
    }
    for (const item of archetypeItems) {
      const fullPath = path.join(rootDir, item.source || '');
      if (!item.source || !fs.existsSync(fullPath)) {
        errors.push(`H13: registered archetype source missing on disk: ${item.source}`);
      }
    }
  }
  return errors;
}

function checkH14(nonUiTsxEntries) {
  const errors = [];
  const rawControlRegex = /<(?:button|input|select|textarea)\b|<div[^>]*\bonClick\s*=/;
  for (const { name, text } of nonUiTsxEntries) {
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const match = lines[i].match(rawControlRegex);
      if (match) {
        errors.push(`H14: ${name}:${i + 1} contains banned raw HTML control or clickable div: ${match[0]}`);
      }
    }
  }
  return errors;
}

function checkH15(styleTargetEntries, cssText) {
  const errors = [];
  const staticStylePropRegex = /(?:^|[,{;\s])(?:color|backgroundColor|borderColor|borderRadius|fontSize|boxShadow|zIndex)\s*:/;
  const styleBlockRegex = /style=\{\{([^}]*)\}\}/gs;
  for (const { name, text } of styleTargetEntries) {
    let match = styleBlockRegex.exec(text);
    while (match !== null) {
      const inner = match[1];
      const propMatch = inner.match(staticStylePropRegex);
      if (propMatch) {
        const line = text.slice(0, match.index).split(/\r?\n/).length;
        errors.push(`H15: ${name}:${line} has static inline style property "${propMatch[0].trim()}"`);
      }
      match = styleBlockRegex.exec(text);
    }
    styleBlockRegex.lastIndex = 0;
  }

  const cssLines = cssText.split(/\r?\n/);
  for (let i = 0; i < cssLines.length; i += 1) {
    const line = cssLines[i];
    if (/font-size\s*:\s*[0-9.]+(?:px|rem|em|%)/i.test(line)) {
      errors.push(`H15: apps/h5-mobile/src/index.css:${i + 1} has hardcoded numeric font-size: ${line.trim()}`);
    }
    const pxMatch = line.match(/font-size\s*:\s*([0-9.]+)px/i);
    if (pxMatch && Number(pxMatch[1]) < 9) {
      errors.push(`H15: apps/h5-mobile/src/index.css:${i + 1} has font-size below 9px floor (${pxMatch[1]}px)`);
    }
    if (line.includes('!important')) {
      errors.push(`H15: apps/h5-mobile/src/index.css:${i + 1} contains banned !important`);
    }
  }
  return errors;
}

function checkH16(overlayContainmentEntries) {
  const errors = [];
  const fixedInsetRegex = /\bfixed\s+inset-/;
  const classNameFixedRegex = /className\s*=\s*"[^"]*\bfixed\b/;
  for (const { name, text } of overlayContainmentEntries) {
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (fixedInsetRegex.test(line) || classNameFixedRegex.test(line)) {
        errors.push(`H16: ${name}:${i + 1} uses banned fixed positioning inside mobile view/component`);
      }
    }
  }
  return errors;
}

function checkH17(tailwindConfigText, paletteEntries) {
  const errors = [];
  if (!tailwindConfigText) {
    errors.push('H17: missing apps/h5-mobile/tailwind.config.ts');
  } else {
    if (/extend\s*:\s*\{\s*\}/.test(tailwindConfigText)) {
      errors.push('H17: apps/h5-mobile/tailwind.config.ts has empty theme.extend: {}');
    }
    if (!/\bcolors\s*:/.test(tailwindConfigText)) {
      errors.push('H17: apps/h5-mobile/tailwind.config.ts must define semantic colors tokens');
    }
    if (!/\bfontSize\s*:/.test(tailwindConfigText)) {
      errors.push('H17: apps/h5-mobile/tailwind.config.ts must define semantic fontSize tokens');
    }
  }

  const hardcodedPaletteRegex = /\b(?:bg-white|bg-slate-\d+|text-slate-\d+|border-slate-\d+|bg-blue-\d+|text-blue-\d+|bg-\[#|text-\[#|border-\[#)/;
  for (const { name, text } of paletteEntries) {
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const match = lines[i].match(hardcodedPaletteRegex);
      if (match) {
        errors.push(`H17: ${name}:${i + 1} contains hardcoded palette class "${match[0]}"`);
      }
    }
  }
  return errors;
}

function checkH18(pkgObj, allSources, mobileComponentFiles) {
  const errors = [];
  const deps = Object.keys(pkgObj?.dependencies || {}).filter((d) => /^@radix-ui\/|^vaul$/.test(d));
  for (const dep of deps) {
    const importRegex = new RegExp(`['"]${dep.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:[/'"])`);
    const used = allSources.some((src) => importRegex.test(src.text));
    if (!used) {
      errors.push(`H18: unused dependency "${dep}" in apps/h5-mobile/package.json`);
    }
  }

  for (const comp of mobileComponentFiles) {
    const stem = comp.stem;
    const refRegex = new RegExp(`\\b${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
    const usedElsewhere = allSources.some((src) => src.name !== comp.relPath && refRegex.test(src.text));
    if (!usedElsewhere) {
      errors.push(`H18: unreferenced mobile component "${comp.relPath}"`);
    }
  }
  return errors;
}

function checkH19(designMdText, cssText) {
  const errors = [];
  if (!designMdText || designMdText.trim().length === 0) {
    errors.push('H19: missing apps/h5-mobile/DESIGN.md');
  } else {
    if (!/\bcard\s*:\s*8px\b/i.test(designMdText)) {
      errors.push('H19: apps/h5-mobile/DESIGN.md must declare card: 8px radius');
    }
    if (!/#191b1f\b/i.test(designMdText)) {
      errors.push('H19: apps/h5-mobile/DESIGN.md must declare #191B1F charcoal dark canvas');
    }
    if (!/\bbutton-primary\s*:\s*44px\b/i.test(designMdText)) {
      errors.push('H19: apps/h5-mobile/DESIGN.md must declare button-primary: 44px touch target');
    }
  }

  if (!/--m-radius-card\s*:\s*8px\b/i.test(cssText)) {
    errors.push('H19: apps/h5-mobile/src/index.css must lock --m-radius-card: 8px');
  }
  if (!/--m-radius-control\s*:\s*6px\b/i.test(cssText)) {
    errors.push('H19: apps/h5-mobile/src/index.css must lock --m-radius-control: 6px');
  }
  if (!/--m-radius-tag\s*:\s*4px\b/i.test(cssText)) {
    errors.push('H19: apps/h5-mobile/src/index.css must lock --m-radius-tag: 4px');
  }

  const darkBlockMatch = cssText.match(/\[data-theme="dark"\]\s*\{([^}]*)\}/);
  const darkBlock = darkBlockMatch ? darkBlockMatch[1] : '';
  if (!/--m-surface-page\s*:\s*#191b1f\b/i.test(darkBlock)) {
    errors.push('H19: apps/h5-mobile/src/index.css [data-theme="dark"] must lock --m-surface-page: #191b1f');
  }
  return errors;
}

const REQUIRED_ARCHETYPE_IDS = [
  'messaging_im',
  'notification_center',
  'home_workbench',
  'list_workflow',
  'detail_record',
  'form_entity_picker',
  'media_photo_picker',
  'search_discovery',
  'result_exception',
  'profile_portal'
];

function checkH20(registryObj, catalogRailText, rootDir) {
  const errors = [];
  const coverage = registryObj?.archetypeCoverage;
  if (!Array.isArray(coverage) || coverage.length === 0) {
    errors.push('H20: contracts/mobile-ui-registry.json missing archetypeCoverage array');
  } else {
    const byId = new Map();
    for (const entry of coverage) {
      if (entry?.id) {
        byId.set(entry.id, entry);
      }
    }
    for (const reqId of REQUIRED_ARCHETYPE_IDS) {
      const entry = byId.get(reqId);
      if (!entry) {
        errors.push(`H20: archetypeCoverage missing required archetype "${reqId}"`);
        continue;
      }
      if (entry.status === 'implemented') {
        if (!Array.isArray(entry.views) || entry.views.length === 0) {
          errors.push(`H20: archetype "${reqId}" marked implemented must declare non-empty views array`);
        } else {
          for (const viewPath of entry.views) {
            const fullPath = path.join(rootDir, viewPath || '');
            if (!viewPath || !fs.existsSync(fullPath)) {
              errors.push(`H20: archetype "${reqId}" view missing on disk: ${viewPath}`);
            }
          }
        }
      } else if (entry.status === 'intentionally_deferred') {
        if (typeof entry.rationale !== 'string' || entry.rationale.trim().length === 0) {
          errors.push(`H20: archetype "${reqId}" marked intentionally_deferred must provide non-empty rationale`);
        }
      } else {
        errors.push(`H20: archetype "${reqId}" has invalid status "${entry.status}"`);
      }
    }
  }

  if (!catalogRailText) {
    errors.push('H20: missing apps/h5-mobile/src/components/mobile/MobileCatalogRail.tsx');
  } else {
    const blockMatch = catalogRailText.match(/MOBILE_CATALOG_CATEGORIES\s*:\s*CatalogCategory\[\]\s*=\s*\[([\s\S]*?)\];/);
    const block = blockMatch ? blockMatch[1] : '';
    const catMatches = block.match(/\bitems\s*:\s*\[/g) || [];
    if (catMatches.length < 8) {
      errors.push(`H20: MobileCatalogRail.tsx must define >= 8 categories (found ${catMatches.length})`);
    }
  }
  return errors;
}

function checkH21(appShellText, cssText) {
  const errors = [];
  if (!appShellText) {
    errors.push('H21: missing apps/h5-mobile/src/components/mobile/AppShell.tsx');
  } else {
    if (!appShellText.includes('data-shell-level')) {
      errors.push('H21: AppShell.tsx must expose data-shell-level attribute for L1/L2 isolation');
    }
    if (!appShellText.includes('isSecondary')) {
      errors.push('H21: AppShell.tsx must accept and evaluate isSecondary flag');
    }
    if (!/!isSecondary\s*&&\s*!hideNavBar|isSecondary\s*\?\s*null/.test(appShellText) && !/hideNavBar\s*\|\|\s*isSecondary/.test(appShellText)) {
      errors.push('H21: AppShell.tsx must conditionally hide global header when isSecondary is true');
    }
    if (!/!isSecondary\s*&&\s*showTabs|showTabs\s*&&\s*!isSecondary|isSecondary\s*\?\s*null/.test(appShellText)) {
      errors.push('H21: AppShell.tsx must conditionally hide MobileTabBar when isSecondary is true');
    }
  }
  if (!cssText.includes('::-webkit-search-cancel-button')) {
    errors.push('H21: apps/h5-mobile/src/index.css must suppress native ::-webkit-search-cancel-button');
  }
  return errors;
}

function checkH22(registryObj, h5SrcFiles, rootDir) {
  const errors = [];
  const v3 = registryObj?.v3Architecture;
  if (!v3 || typeof v3 !== 'object') {
    errors.push('H22: contracts/mobile-ui-registry.json missing v3Architecture object');
    return errors;
  }
  if (v3.schemaVersion !== '3.0.0') {
    errors.push(`H22: v3Architecture.schemaVersion must be "3.0.0" (found "${v3.schemaVersion}")`);
  }

  const domains = Array.isArray(v3.domains) ? v3.domains : [];
  const domainIds = new Set();
  for (const d of domains) {
    if (d?.id) {
      if (domainIds.has(d.id)) {
        errors.push(`H22: duplicate domain id "${d.id}"`);
      }
      domainIds.add(d.id);
    }
  }
  if (domains.length < 1 || domainIds.size !== domains.length) {
    errors.push(`H22: expected at least 1 unique domain (found ${domains.length} entries, ${domainIds.size} unique)`);
  }

  const masters = Array.isArray(v3.masters) ? v3.masters : [];
  const masterIds = new Set();
  const ownedMasterIds = new Set();
  for (const d of domains) {
    const list = Array.isArray(d?.masterIds) ? d.masterIds : [];
    for (const mid of list) {
      if (ownedMasterIds.has(mid)) {
        errors.push(`H22: master "${mid}" assigned to multiple domains`);
      }
      ownedMasterIds.add(mid);
    }
  }

  const waveCounts = { P0: 0, P1: 0, P2: 0 };
  for (const m of masters) {
    if (!m?.id) {
      errors.push('H22: master entry missing id');
      continue;
    }
    if (masterIds.has(m.id)) {
      errors.push(`H22: duplicate master id "${m.id}"`);
    }
    masterIds.add(m.id);
    if (!domainIds.has(m.domainId)) {
      errors.push(`H22: master "${m.id}" references unknown domainId "${m.domainId}"`);
    }
    if (m.wave === 'P0' || m.wave === 'P1' || m.wave === 'P2') {
      waveCounts[m.wave] += 1;
    } else {
      errors.push(`H22: master "${m.id}" has invalid wave "${m.wave}"`);
    }
    if (!m.componentFile) {
      errors.push(`H22: master "${m.id}" missing componentFile`);
    } else {
      const fullPath = path.join(rootDir, 'apps/h5-mobile/src/views', m.componentFile);
      if (!fs.existsSync(fullPath)) {
        errors.push(`H22: master "${m.id}" componentFile missing on disk: ${m.componentFile}`);
      }
    }
  }

  if (masters.length < 1 || masterIds.size !== masters.length) {
    errors.push(`H22: expected at least 1 unique master (found ${masters.length} entries, ${masterIds.size} unique)`);
  }
  if (ownedMasterIds.size !== masterIds.size) {
    errors.push(`H22: domains[].masterIds must cover all unique masters (owned=${ownedMasterIds.size}, masters=${masterIds.size})`);
  }
  const waveSum = waveCounts.P0 + waveCounts.P1 + waveCounts.P2;
  if (waveSum !== masters.length) {
    errors.push(`H22: waveCounts sum (${waveSum}) must equal masters.length (${masters.length})`);
  }

  const l2States = Array.isArray(v3.l2States) ? v3.l2States : [];
  const stateCodes = new Set();
  for (const s of l2States) {
    if (s?.code) {
      if (stateCodes.has(s.code)) {
        errors.push(`H22: duplicate l2State code "${s.code}"`);
      }
      stateCodes.add(s.code);
    }
  }
  if (stateCodes.size !== l2States.length) {
    errors.push(`H22: expected unique l2States codes (found ${l2States.length} entries, ${stateCodes.size} unique)`);
  }

  const base64Regex = /data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]{10001,}/;
  for (const file of h5SrcFiles || []) {
    if (base64Regex.test(file.text)) {
      errors.push(`H22: oversized base64 data:image payload (>10000 chars) in ${file.name}`);
    }
  }

  return errors;
}

function checkH23(h5SrcFiles) {
  const errors = [];
  const classNameExprRegex = /className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([\s\S]*?)\})/g;
  const fourSidedBrandBorderRegex = /(?<![-a-zA-Z])border-\[var\(--brand-primary\)\]/;
  const demoTriggerRegex = /模拟错误|模拟异常|模拟失败/;

  for (const file of h5SrcFiles || []) {
    const text = String(file?.text || '');
    const normName = String(file?.name || '').replace(/\\/g, '/');

    classNameExprRegex.lastIndex = 0;
    let match = classNameExprRegex.exec(text);
    while (match !== null) {
      const expr = match[1] ?? match[2] ?? match[3] ?? '';
      if (expr.includes('border-b-2') && fourSidedBrandBorderRegex.test(expr)) {
        errors.push(
          `H23-A: ${normName} combines border-b-2 with 4-sided border-[var(--brand-primary)] (use border-0 border-b-2 border-b-[var(--brand-primary)])`
        );
      }
      match = classNameExprRegex.exec(text);
    }

    if (
      normName.includes('apps/h5-mobile/src/views/') &&
      !/scan/i.test(normName) &&
      demoTriggerRegex.test(text)
    ) {
      errors.push(
        `H23-B: ${normName} contains in-screen demo trigger text (模拟错误/模拟异常/模拟失败)`
      );
    }

    if (normName.endsWith('apps/h5-mobile/src/components/mobile/AppShell.tsx')) {
      const mainMatch = text.match(/<main\s+className=(?:\{([\s\S]*?)\}|"([^"]*)"|'([^']*)')>/);
      const mainCls = mainMatch ? (mainMatch[1] ?? mainMatch[2] ?? mainMatch[3] ?? '') : '';
      const hasOuterPadding = /\b(?:p|px|py|pt|pb|pl|pr)-\S+/.test(mainCls);
      const unconditionalZeroPad = Boolean(mainMatch) && mainCls.includes('overflow-hidden') && !hasOuterPadding;
      const guardsSecondaryFullBleed =
        /const\s+isFullBleed\s*=\s*(?:fullBleed\s*\|\|\s*isSecondary|isSecondary\s*\|\|\s*fullBleed)/.test(text) &&
        /\$\{isFullBleed\s*\?\s*'overflow-hidden'/.test(mainCls);
      const directInlineFullBleed =
        /\$\{\(\s*(?:fullBleed\s*\|\|\s*isSecondary|isSecondary\s*\|\|\s*fullBleed)\s*\)\s*\?\s*'overflow-hidden'/.test(mainCls);
      if (!unconditionalZeroPad && !guardsSecondaryFullBleed && !directInlineFullBleed) {
        errors.push(
          'H23-C: apps/h5-mobile/src/components/mobile/AppShell.tsx must enforce full-bleed zero-padding on <main> whenever isSecondary is true'
        );
      }
    }
  }

  return errors;
}

function collectCssFiles(dirPath, acc = []) {
  if (!fs.existsSync(dirPath)) {
    return acc;
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectCssFiles(full, acc);
    } else if (entry.name.endsWith('.css')) {
      acc.push(full);
    }
  }
  return acc;
}

function checkH24(cssText, sourceEntries) {
  const errors = [];
  const defined = new Set();
  const defRegex = /(--[a-zA-Z0-9-]+)\s*:/g;
  let defMatch = defRegex.exec(cssText);
  while (defMatch !== null) {
    defined.add(defMatch[1]);
    defMatch = defRegex.exec(cssText);
  }
  for (const entry of sourceEntries || []) {
    const normName = String(entry?.name || '').replace(/\\/g, '/');
    const text = String(entry?.text || '');
    if (normName.endsWith('.css')) {
      defRegex.lastIndex = 0;
      let extraDef = defRegex.exec(text);
      while (extraDef !== null) {
        defined.add(extraDef[1]);
        extraDef = defRegex.exec(text);
      }
    }
  }

  const refRegex = /var\(\s*(--[a-zA-Z0-9-]+)/g;
  for (const entry of sourceEntries || []) {
    const normName = String(entry?.name || '').replace(/\\/g, '/');
    const text = String(entry?.text || '');
    const seenInFile = new Set();
    refRegex.lastIndex = 0;
    let refMatch = refRegex.exec(text);
    while (refMatch !== null) {
      const varName = refMatch[1];
      if (!varName.startsWith('--tw-') && !defined.has(varName) && !seenInFile.has(varName)) {
        seenInFile.add(varName);
        errors.push(`H24: ${normName} references undefined CSS custom property "${varName}"`);
      }
      refMatch = refRegex.exec(text);
    }
  }
  return errors;
}

const SHADCN_SEMANTIC_COLORS = new Set([
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'destructive-foreground',
  'popover',
  'popover-foreground',
  'card',
  'card-foreground',
  'background',
  'foreground',
  'input',
  'ring',
  'border',
  'sidebar',
  'sidebar-foreground',
  'sidebar-primary',
  'sidebar-primary-foreground',
  'sidebar-accent',
  'sidebar-accent-foreground',
  'sidebar-border',
  'sidebar-ring'
]);

const COLOR_UTILITY_RE = /^(?:text|bg|border-t|border-b|border-l|border-r|border-x|border-y|border|ring|fill|stroke|divide|from|via|to)-([a-z][a-z0-9-]*)$/;
const NUMERIC_TEXT_SIZE_RE = /^text-(\d+)$/;

function collectColorKeysFromObject(objLiteral, prefix, out) {
  for (const prop of objLiteral.properties) {
    if (!ts.isPropertyAssignment(prop)) {
      continue;
    }
    const rawKey = ts.isIdentifier(prop.name)
      ? prop.name.text
      : ts.isStringLiteral(prop.name) || ts.isNumericLiteral(prop.name)
        ? prop.name.text
        : null;
    if (!rawKey) {
      continue;
    }
    const key = rawKey === 'DEFAULT' ? prefix : prefix ? `${prefix}-${rawKey}` : rawKey;
    if (ts.isObjectLiteralExpression(prop.initializer)) {
      collectColorKeysFromObject(prop.initializer, key, out);
    } else if (key) {
      out.add(key);
    }
  }
}

function getPropertyNameText(node) {
  if (ts.isIdentifier(node.name)) {
    return node.name.text;
  }
  if (ts.isStringLiteral(node.name) || ts.isNumericLiteral(node.name)) {
    return node.name.text;
  }
  return '';
}

function extractDefinedTailwindTheme(tailwindConfigText) {
  const colors = new Set();
  const fontSizes = new Set();
  if (!tailwindConfigText) {
    return { colors, fontSizes };
  }
  const sf = ts.createSourceFile(
    'tailwind.config.ts',
    tailwindConfigText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  const scanThemeObject = (objLiteral) => {
    for (const prop of objLiteral.properties) {
      if (!ts.isPropertyAssignment(prop)) {
        continue;
      }
      const propName = getPropertyNameText(prop);
      if (propName === 'colors' && ts.isObjectLiteralExpression(prop.initializer)) {
        collectColorKeysFromObject(prop.initializer, '', colors);
      } else if (propName === 'fontSize' && ts.isObjectLiteralExpression(prop.initializer)) {
        for (const fsProp of prop.initializer.properties) {
          if (!ts.isPropertyAssignment(fsProp)) {
            continue;
          }
          const key = getPropertyNameText(fsProp);
          if (key) {
            fontSizes.add(key);
          }
        }
      } else if (propName === 'extend' && ts.isObjectLiteralExpression(prop.initializer)) {
        scanThemeObject(prop.initializer);
      }
    }
  };
  const visit = (node) => {
    if (
      ts.isPropertyAssignment(node) &&
      getPropertyNameText(node) === 'theme' &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      scanThemeObject(node.initializer);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { colors, fontSizes };
}

function stripTailwindVariantPrefixes(token) {
  let depth = 0;
  let lastColon = -1;
  for (let i = 0; i < token.length; i += 1) {
    const ch = token[i];
    if (ch === '[') {
      depth += 1;
    } else if (ch === ']' && depth > 0) {
      depth -= 1;
    } else if (ch === ':' && depth === 0) {
      lastColon = i;
    }
  }
  return lastColon >= 0 ? token.slice(lastColon + 1) : token;
}

function checkH25(tailwindConfigText, sourceEntries) {
  const errors = [];
  const { colors: definedColors, fontSizes: definedFontSizes } = extractDefinedTailwindTheme(tailwindConfigText);
  for (const entry of sourceEntries || []) {
    const normName = String(entry?.name || '').replace(/\\/g, '/');
    const text = String(entry?.text || '');
    if (!/\.(ts|tsx)$/.test(normName)) {
      continue;
    }
    const sf = ts.createSourceFile(
      normName,
      text,
      ts.ScriptTarget.Latest,
      true,
      normName.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    );
    const seen = new Set();
    const checkLiteral = (rawText, pos) => {
      const line = sf.getLineAndCharacterOfPosition(pos).line + 1;
      const tokens = rawText.split(/\s+/);
      for (const rawTok of tokens) {
        if (!rawTok || rawTok.includes(':' + '/' + '/')) {
          continue;
        }
        const withoutVariant = stripTailwindVariantPrefixes(rawTok);
        const withoutImportant = withoutVariant.startsWith('!') ? withoutVariant.slice(1) : withoutVariant;
        const baseTok = withoutImportant.replace(/\/[0-9[\]%a-zA-Z.-]+$/, '');
        const numSizeMatch = baseTok.match(NUMERIC_TEXT_SIZE_RE);
        if (numSizeMatch) {
          const sizeKey = numSizeMatch[1];
          if (!definedFontSizes.has(sizeKey)) {
            const dedupeKey = `${line}:${baseTok}`;
            if (!seen.has(dedupeKey)) {
              seen.add(dedupeKey);
              errors.push(`H25: ${normName}:${line} uses undefined numeric Tailwind fontSize class "${baseTok}"`);
            }
          }
          continue;
        }
        const match = baseTok.match(COLOR_UTILITY_RE);
        if (!match) {
          continue;
        }
        const colorName = match[1];
        if (SHADCN_SEMANTIC_COLORS.has(colorName) && !definedColors.has(colorName)) {
          const dedupeKey = `${line}:${baseTok}`;
          if (!seen.has(dedupeKey)) {
            seen.add(dedupeKey);
            errors.push(`H25: ${normName}:${line} uses undefined semantic Tailwind color class "${baseTok}"`);
          }
        }
      }
    };
    const visit = (node) => {
      if (
        ts.isStringLiteral(node) ||
        ts.isNoSubstitutionTemplateLiteral(node) ||
        ts.isTemplateHead(node) ||
        ts.isTemplateMiddle(node) ||
        ts.isTemplateTail(node)
      ) {
        checkLiteral(node.text, node.getStart(sf));
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  return errors;
}

const L2_ZERO_TABBAR_VIEWS = [
  'ApprovalActionView.tsx',
  'DetailView.tsx',
  'WorkflowFormView.tsx',
  'MultiTabSubtableFormView.tsx',
  'BatchScanSplitView.tsx',
  'OutboundOrderFormView.tsx',
  'QuestionnaireFormView.tsx'
];

function checkH26(sourceEntries) {
  const errors = [];
  const fakeChromeRe = /(?:data-testid\s*=\s*['"](?:role-switcher|clock-toggle)['"]|\brole-switcher\b|\bclock-toggle\b)/;
  for (const entry of sourceEntries || []) {
    const normName = String(entry?.name || '').replace(/\\/g, '/');
    const text = String(entry?.text || '');
    const isViewFile = normName.includes('/views/') || normName.startsWith('views/');
    if (!isViewFile) {
      continue;
    }
    const baseName = path.basename(normName);
    if (L2_ZERO_TABBAR_VIEWS.includes(baseName)) {
      if (/<MobileTabBar\b/.test(text) || /showTabs\s*=\s*\{\s*true\s*\}/.test(text)) {
        errors.push(`H26: L2 view ${normName} must NEVER render MobileTabBar or showTabs={true}`);
      }
      if (/role\s*=\s*['"]tablist['"]/.test(text)) {
        const tabCount = (text.match(/role\s*=\s*['"]tab['"]/g) || []).length;
        if (tabCount >= 4) {
          errors.push(`H26: L2 view ${normName} must NEVER render a 4-tab bottom navigation bar (${tabCount} tabs)`);
        }
      }
    }
    if (fakeChromeRe.test(text)) {
      const m = text.match(fakeChromeRe);
      errors.push(`H26: ${normName} must NOT inject invented screen chrome "${m[0]}" inside phone canvas`);
    }
  }
  return errors;
}

function runSelfTest() {
  const badH1 = checkH1({ capabilities: [], mobileWorkspace: { tabs: [{ id: 'a' }] } });
  const goodH1 = checkH1({
    capabilities: Array.from({ length: 6 }, (_, i) => ({
      id: `cap.${i}`,
      surfaces: { pc: { available: true }, mobile: { available: true } }
    })),
    mobileWorkspace: { tabs: [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }] }
  });

  const badH2 = checkH2(Array.from({ length: 260 }, () => 'const x = 1;').join('\n'), ['DecisionCard.tsx'], []);
  const goodH2 = checkH2(
    'export default function App() { return null; }\n',
    ['DecisionCard.tsx', 'AgentActionCard.tsx', 'MobilePromptBar.tsx'],
    ['MobileBottomSheet.tsx']
  );

  const badH3 = checkH3('body { color: black; }');
  const goodH3 = checkH3(
    '[data-brand="blue"]{} [data-brand="red"]{} [data-brand="gold"]{} [data-brand="cyan"]{} [data-brand="green"]{} [data-theme="dark"]{}'
  );

  const badH4 = checkH4('<input onKeyDown={() => {}} />');
  const goodH4 = checkH4('onCompositionStart onCompositionEnd isComposing');

  const badH5 = checkH5('export function H5StoreProvider() {}');
  const goodH5 = checkH5('const submittingRef = null; const submittingId = null; const resetAllData = () => {};');

  const badH6 = checkH6(':root { --h5-bg: #fff; }');
  const goodH6 = checkH6(':root { --m-canvas: #f3f5f8; --m-surface-1: #fff; } @container mobile-app (min-width: 600px) {}');

  const badH7 = checkH7('export function DevicePreview() { return null; }');
  const goodH7 = checkH7('device-slab device-fold ResizeObserver mobile-overlay-root');

  const badH8 = checkH8('createPortal(el, document.body); className="fixed inset-0"', 'className="fixed inset-0"');
  const goodH8 = checkH8('createPortal(el, overlayRoot); style={{ position: "absolute", inset: 0 }}', '<MobileBottomSheet />');

  const badH9 = checkH9({ dependencies: { 'antd-mobile': '5.0.0' } }, [{ name: 'Bad.tsx', text: "import { Button } from 'konsta';" }]);
  const goodH9 = checkH9({ dependencies: { '@radix-ui/react-dialog': '1.3.6' } }, [{ name: 'Good.tsx', text: "import React from 'react';" }]);

  const badH10 = checkH10([{ name: 'View.tsx', text: "import * as D from '@radix-ui/react-dialog'; export const P = () => <button onClick={() => createPortal(null, document.body)}>x</button>;" }]);
  const goodH10 = checkH10([{ name: 'View.tsx', text: 'export const P = () => <MobileButton>x</MobileButton>;' }]);

  const badH11 = checkH11(
    [{ name: 'View.tsx', text: 'export const P = () => <div className="bg-[#fff]" style={{ color: "red" }} />;' }],
    { frozenVersion: '0.9.0', wave1Frozen: false, wave2Complete: false, components: [{ source: 'nonexistent.tsx' }] },
    process.cwd()
  );
  const goodH11 = checkH11(
    [{ name: 'View.tsx', text: 'export const P = () => <div className="space-y-2" />;' }],
    { frozenVersion: '1.0.0', wave1Frozen: true, wave2Complete: true, components: [{ source: 'package.json' }] },
    process.cwd()
  );

  const badH12 = checkH12('background: linear-gradient(red, blue)', '<div></div>', '<div data-testid="h5-theme-dark" />');
  const goodH12 = checkH12('backgroundColor: "#000000"', 'h5-reset-demo-data h5-theme-dark h5-brand-', '<div>profile</div>');

  const badH13 = checkH13(
    "export const T = [{ label: '采购与库存管理' }, { label: '审批/报销' }];",
    { wave3Complete: false, components: [{ category: 'archetype', source: 'missing-archetype.tsx' }] },
    process.cwd()
  );
  const goodH13 = checkH13(
    "export const T = [{ label: '待办审批' }, { label: '审批申请' }];",
    {
      wave3Complete: true,
      components: Array.from({ length: 10 }, () => ({ category: 'archetype', source: 'package.json' }))
    },
    process.cwd()
  );

  const badH14 = checkH14([
    { name: 'views/Raw.tsx', text: '<button>ok</button>\n<input />\n<select />\n<textarea />\n<div onClick={() => {}}>x</div>' }
  ]);
  const goodH14 = checkH14([
    { name: 'views/Clean.tsx', text: '<Button>ok</Button><Input /><MobileTextArea /><div>static</div>' }
  ]);

  const badH15 = checkH15(
    [{ name: 'views/Inline.tsx', text: '<div style={{ color: "red", backgroundColor: "#fff" }} />' }],
    '.a { font-size: 8px !important; }\n.b { font-size: 14px; }'
  );
  const goodH15 = checkH15(
    [{ name: 'views/Dynamic.tsx', text: '<div style={{ transform: "scale(1)", width: 100, height: 200, minHeight: 50, maxHeight: 300 }} />' }],
    ':root { --text-base: 14px; }\n.a { font-size: var(--text-base); }'
  );

  const badH16 = checkH16([
    { name: 'views/Overlay.tsx', text: '<div className="fixed inset-0 bg-black/40" />\n<div className="fixed bottom-0" />' }
  ]);
  const goodH16 = checkH16([
    { name: 'views/Overlay.tsx', text: '<div className="absolute inset-0" />' }
  ]);

  const badH17 = checkH17(
    'export default { theme: { extend: {} } };',
    [{ name: 'views/Color.tsx', text: '<div className="bg-white text-slate-900 bg-[#fff]" />' }]
  );
  const goodH17 = checkH17(
    'export default { theme: { extend: { colors: { surface: "var(--m-surface-card)" }, fontSize: { base: "var(--text-base)" } } } };',
    [{ name: 'views/Color.tsx', text: '<div className="bg-surface text-base" />' }]
  );

  const badH18 = checkH18(
    { dependencies: { '@radix-ui/react-switch': '1.0.0', vaul: '1.0.0' } },
    [{ name: 'apps/h5-mobile/src/App.tsx', text: 'export const App = () => null;' }],
    [{ stem: 'UnusedWidget', relPath: 'apps/h5-mobile/src/components/mobile/ui/UnusedWidget.tsx' }]
  );
  const goodH18 = checkH18(
    { dependencies: { '@radix-ui/react-dialog': '1.0.0' } },
    [
      { name: 'apps/h5-mobile/src/components/ui/dialog.tsx', text: "import * as Dialog from '@radix-ui/react-dialog';" },
      { name: 'apps/h5-mobile/src/App.tsx', text: "import { UsedWidget } from './components/mobile/ui/UsedWidget';" }
    ],
    [{ stem: 'UsedWidget', relPath: 'apps/h5-mobile/src/components/mobile/ui/UsedWidget.tsx' }]
  );

  const badH19 = checkH19(
    'radius:\n  card: 12px\ncolors:\n  dark:\n    page: "#000000"\ncomponents:\n  button-primary: 36px\n',
    ':root { --m-radius-card: 12px; --m-radius-control: 8px; --m-radius-tag: 6px; }\n[data-theme="dark"] { --m-surface-page: #000000; }'
  );
  const goodH19 = checkH19(
    'radius:\n  card: 8px\ncolors:\n  dark:\n    page: "#191B1F"\ncomponents:\n  button-primary: 44px\n',
    ':root { --m-radius-card: 8px; --m-radius-control: 6px; --m-radius-tag: 4px; }\n[data-theme="dark"] { --m-surface-page: #191b1f; }'
  );

  const badH20 = checkH20(
    {
      archetypeCoverage: [
        { id: 'messaging_im', status: 'implemented', views: ['missing-view.tsx'] },
        { id: 'notification_center', status: 'intentionally_deferred', rationale: '' }
      ]
    },
    'export const MOBILE_CATALOG_CATEGORIES: CatalogCategory[] = [{ id: "home", items: [] }];',
    process.cwd()
  );
  const goodH20 = checkH20(
    {
      archetypeCoverage: REQUIRED_ARCHETYPE_IDS.map((id, idx) =>
        idx === 0
          ? { id, status: 'intentionally_deferred', rationale: 'Deferred in synthetic probe' }
          : { id, status: 'implemented', views: ['package.json'] }
      )
    },
    `export const MOBILE_CATALOG_CATEGORIES: CatalogCategory[] = [${Array.from({ length: 8 }, (_, i) => `{ id: "c${i}", items: [] }`).join(',')}];`,
    process.cwd()
  );

  const badH21 = checkH21(
    'export function AppShell({ children }: any) { return <div>{children}</div>; }',
    ':root { --m-radius-card: 8px; }'
  );
  const goodH21 = checkH21(
    'export function AppShell({ isSecondary, hideNavBar, showTabs, children }: any) { return <div data-shell-level={isSecondary ? "L2" : "L1"}>{!isSecondary && !hideNavBar ? <MobileNavBar /> : null}{children}{!isSecondary && showTabs ? <MobileTabBar /> : null}</div>; }',
    'input[type="search"]::-webkit-search-cancel-button { display: none; }'
  );

  const badH22 = checkH22(
    { v3Architecture: { schemaVersion: '2.0.0', domains: [], masters: [], l2States: [] } },
    [{ name: 'bad.tsx', text: `data:image/png;base64,${'A'.repeat(10005)}` }],
    process.cwd()
  );
  const probeDomains = Array.from({ length: 15 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return { id: `DOM-${num}`, name: `域${num}`, masterIds: [] };
  });
  const probeMasters = Array.from({ length: 44 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const domIdx = idx % 15;
    const id = `TPL-${num}`;
    probeDomains[domIdx].masterIds.push(id);
    const wave = idx < 22 ? 'P0' : idx < 35 ? 'P1' : 'P2';
    return {
      id,
      name: `母版${num}`,
      domainId: probeDomains[domIdx].id,
      wave,
      shellLevel: 'L2',
      catalogPageId: `tpl-${num}`,
      componentFile: '../../../../package.json'
    };
  });
  const probeStates = Array.from({ length: 28 }, (_, idx) => ({
    code: `NET-${String(idx + 1).padStart(2, '0')}`,
    family: 'NET',
    name: `状态${idx + 1}`
  }));
  const goodH22 = checkH22(
    {
      v3Architecture: {
        schemaVersion: '3.0.0',
        designSystemVersion: '2.1',
        brandPrimary: '#0D65E8',
        domains: probeDomains,
        masters: probeMasters,
        l2States: probeStates
      }
    },
    [{ name: 'good.tsx', text: 'export const ok = true;' }],
    process.cwd()
  );

  const badH23 = checkH23([
    {
      name: 'apps/h5-mobile/src/views/BadTab.tsx',
      text: '<Button className={active ? "border-b-2 border-[var(--brand-primary)]" : ""}>Tab</Button>'
    },
    {
      name: 'apps/h5-mobile/src/views/v3/BadOtp.tsx',
      text: '<button>模拟错误状态</button>'
    },
    {
      name: 'apps/h5-mobile/src/components/mobile/AppShell.tsx',
      text: '<main className={`min-h-0 flex-1 ${fullBleed ? \'overflow-hidden\' : \'px-3.5 py-3\'}`}>{children}</main>'
    }
  ]);
  const goodH23 = checkH23([
    {
      name: 'apps/h5-mobile/src/views/GoodTab.tsx',
      text: '<Button className={active ? "border-0 border-b-2 border-b-[var(--brand-primary)]" : "border-0 border-b-2 border-b-transparent"}>Tab</Button>'
    },
    {
      name: 'apps/h5-mobile/src/views/v3/GoodScanView.tsx',
      text: '<button>模拟失败</button>'
    },
    {
      name: 'apps/h5-mobile/src/components/mobile/AppShell.tsx',
      text: '<main className="scrollbar-none min-h-0 flex-1 overflow-hidden">{children}</main>'
    }
  ]);

  const badH24 = checkH24(
    ':root { --m-surface-card: #ffffff; }',
    [
      {
        name: 'apps/h5-mobile/src/views/BadVars.tsx',
        text: '<div className="bg-[var(--m-surface)] border-[var(--m-border-subtle)]" />'
      },
      {
        name: 'apps/h5-mobile/src/extra.css',
        text: '.x { background: var(--m-inset); }'
      }
    ]
  );
  const goodH24 = checkH24(
    ':root { --m-surface-card: #ffffff; --m-surface: var(--m-surface-card); --m-border-default: #eee; --m-border-subtle: var(--m-border-default); }',
    [
      {
        name: 'apps/h5-mobile/src/views/GoodVars.tsx',
        text: '<div className="bg-[var(--m-surface)] border-[var(--m-border-subtle)] ring-[var(--tw-ring-color)]" />'
      },
      {
        name: 'apps/h5-mobile/src/extra.css',
        text: '.x { background: var(--m-surface-card); }'
      }
    ]
  );

  const probeTailwindConfig = `
    export default {
      theme: {
        extend: {
          colors: {
            'm-surface': 'var(--m-surface-card)',
            brand: {
              DEFAULT: 'var(--brand-primary)',
              soft: 'var(--brand-primary-soft)'
            }
          },
          fontSize: {
            '11': ['11px', { lineHeight: '16px' }],
            '13': ['13px', { lineHeight: '18px' }]
          }
        }
      }
    };
  `;
  const badH25 = checkH25(probeTailwindConfig, [
    {
      name: 'apps/h5-mobile/src/views/BadSemantic.tsx',
      text: `
        export const Bad = () => (
          <div className="text-primary-foreground bg-primary text-muted-foreground bg-card border-input hover:bg-destructive/90 focus-visible:ring-ring bg-border text-10 text-12 hover:text-14" />
        );
      `
    }
  ]);
  const goodH25 = checkH25(probeTailwindConfig, [
    {
      name: 'apps/h5-mobile/src/views/GoodSemantic.tsx',
      text: `
        export const Good = () => (
          <div className="text-white bg-[var(--brand-primary)] bg-m-surface text-brand bg-brand-soft border border-t border-b border-l border-r border-x border-y border-0 border-2 border-dashed border-solid border-none text-slate-500 text-sm text-base text-lg text-xs text-11 text-13 text-[10px] text-[11px] text-center text-left text-right text-ellipsis text-wrap text-nowrap ring-0 ring-1 ring-2 ring-inset ring-offset-2 bg-none bg-gradient-to-r bg-opacity-50 bg-clip-text" />
        );
      `
    }
  ]);

  const badH26 = checkH26([
    {
      name: 'apps/h5-mobile/src/views/v3/ApprovalActionView.tsx',
      text: 'export const V = () => <div><MobileTabBar /><div data-testid="role-switcher" /></div>;'
    },
    {
      name: 'apps/h5-mobile/src/views/DetailView.tsx',
      text: 'export const V = () => <div data-testid="clock-toggle">17:00</div>;'
    }
  ]);
  const goodH26 = checkH26([
    {
      name: 'apps/h5-mobile/src/views/v3/ApprovalActionView.tsx',
      text: 'export const V = () => <AppShell isSecondary showTabs={false}><div>审批详情</div></AppShell>;'
    },
    {
      name: 'apps/h5-mobile/src/device/DeviceToolbar.tsx',
      text: 'export const T = () => <div data-testid="role-switcher" />;'
    }
  ]);

  const allBadCaught =
    badH1.length > 0 &&
    badH2.length > 0 &&
    badH3.length > 0 &&
    badH4.length > 0 &&
    badH5.length > 0 &&
    badH6.length > 0 &&
    badH7.length > 0 &&
    badH8.length >= 3 &&
    badH9.length >= 2 &&
    badH10.length >= 4 &&
    badH11.length >= 3 &&
    badH12.length >= 5 &&
    badH13.length >= 4 &&
    badH14.length >= 5 &&
    badH15.length >= 4 &&
    badH16.length >= 2 &&
    badH17.length >= 4 &&
    badH18.length >= 3 &&
    badH19.length >= 7 &&
    badH20.length >= 9 &&
    badH21.length >= 5 &&
    badH22.length >= 4 &&
    badH23.length >= 3 &&
    badH24.length >= 3 &&
    badH25.length >= 11 &&
    badH26.length >= 3;

  const allGoodPassed =
    goodH1.length === 0 &&
    goodH2.length === 0 &&
    goodH3.length === 0 &&
    goodH4.length === 0 &&
    goodH5.length === 0 &&
    goodH6.length === 0 &&
    goodH7.length === 0 &&
    goodH8.length === 0 &&
    goodH9.length === 0 &&
    goodH10.length === 0 &&
    goodH11.length === 0 &&
    goodH12.length === 0 &&
    goodH13.length === 0 &&
    goodH14.length === 0 &&
    goodH15.length === 0 &&
    goodH16.length === 0 &&
    goodH17.length === 0 &&
    goodH18.length === 0 &&
    goodH19.length === 0 &&
    goodH20.length === 0 &&
    goodH21.length === 0 &&
    goodH22.length === 0 &&
    goodH23.length === 0 &&
    goodH24.length === 0 &&
    goodH25.length === 0 &&
    goodH26.length === 0;

  if (!allBadCaught || !allGoodPassed) {
    console.error('SELF-TEST FAILED: verify-h5-ui-hygiene', {
      badCounts: [
        badH1.length, badH2.length, badH3.length, badH4.length, badH5.length,
        badH6.length, badH7.length, badH8.length, badH9.length, badH10.length,
        badH11.length, badH12.length, badH13.length, badH14.length, badH15.length,
        badH16.length, badH17.length, badH18.length, badH19.length, badH20.length,
        badH21.length, badH22.length, badH23.length, badH24.length, badH25.length,
        badH26.length
      ],
      goodCounts: [
        goodH1.length, goodH2.length, goodH3.length, goodH4.length, goodH5.length,
        goodH6.length, goodH7.length, goodH8.length, goodH9.length, goodH10.length,
        goodH11.length, goodH12.length, goodH13.length, goodH14.length, goodH15.length,
        goodH16.length, goodH17.length, goodH18.length, goodH19.length, goodH20.length,
        goodH21.length, goodH22.length, goodH23.length, goodH24.length, goodH25.length,
        goodH26.length
      ]
    });
    process.exit(1);
  }
  console.log('SELF-TEST PASSED: verify-h5-ui-hygiene (H1-H26 negative & positive probes verified)');
}

function resolveH5TargetRoot(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--target' && argv[i + 1]) {
      return path.resolve(process.cwd(), argv[i + 1]);
    }
  }
  return process.cwd();
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
    process.exit(0);
  }

  const root = resolveH5TargetRoot(process.argv.slice(2));
  if (!fs.existsSync(path.join(root, 'apps/h5-mobile'))) {
    console.error(`H5 HYGIENE VIOLATION: target missing physical apps/h5-mobile skeleton: ${root}`);
    process.exit(1);
  }

  const verifyZone0Lock = (rootDir) => {
    const lockPath = path.join(rootDir, 'zone0-lock.json');
    if (!fs.existsSync(lockPath)) {
      return { checked: 0, errors: [] };
    }
    const zErrors = [];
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
        zErrors.push('Zone-0 Lock: entry missing path or sha256');
        continue;
      }
      const abs = path.join(rootDir, item.path);
      if (!fs.existsSync(abs)) {
        zErrors.push(`Zone-0 Lock: missing locked file ${item.path}`);
        continue;
      }
      const actual = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
      if (actual !== item.sha256) {
        zErrors.push(`Zone-0 Lock: SHA-256 mismatch for ${item.path}`);
      }
    }
    return { checked: files.length, errors: zErrors };
  };
  const zone0Check = verifyZone0Lock(root);

  const contractPath = path.join(root, 'contracts/dual-end-contract.json');
  const registryPath = path.join(root, 'contracts/mobile-ui-registry.json');
  const pkgPath = path.join(root, 'apps/h5-mobile/package.json');
  const tailwindConfigPath = path.join(root, 'apps/h5-mobile/tailwind.config.ts');
  const srcDir = path.join(root, 'apps/h5-mobile/src');
  const appPath = path.join(srcDir, 'App.tsx');
  const compDir = path.join(srcDir, 'components/mobile');
  const mobileUiDir = path.join(compDir, 'ui');
  const overlayDir = path.join(compDir, 'overlays');
  const archetypesDir = path.join(compDir, 'archetypes');
  const viewsDir = path.join(srcDir, 'views');
  const qaDir = path.join(srcDir, 'qa');
  const cssPath = path.join(srcDir, 'index.css');
  const promptPath = path.join(compDir, 'MobilePromptBar.tsx');
  const storePath = path.join(srcDir, 'store/h5Store.tsx');
  const devicePreviewPath = path.join(srcDir, 'device/DevicePreview.tsx');
  const deviceToolbarPath = path.join(srcDir, 'device/DeviceToolbar.tsx');
  const bottomSheetPath = path.join(overlayDir, 'MobileBottomSheet.tsx');
  const actionSheetPath = path.join(overlayDir, 'MobileActionSheet.tsx');
  const profilePath = path.join(viewsDir, 'ProfileView.tsx');
  const workspaceTilesPath = path.join(compDir, 'workspaceTiles.ts');

  const contractObj = fs.existsSync(contractPath) ? JSON.parse(fs.readFileSync(contractPath, 'utf8')) : null;
  const registryObj = fs.existsSync(registryPath) ? JSON.parse(fs.readFileSync(registryPath, 'utf8')) : null;
  const pkgObj = fs.existsSync(pkgPath) ? JSON.parse(fs.readFileSync(pkgPath, 'utf8')) : null;
  const tailwindConfigText = fs.existsSync(tailwindConfigPath) ? fs.readFileSync(tailwindConfigPath, 'utf8') : '';
  const appText = fs.existsSync(appPath) ? fs.readFileSync(appPath, 'utf8') : '';
  const compFiles = fs.existsSync(compDir) ? fs.readdirSync(compDir) : [];
  const overlayFiles = fs.existsSync(overlayDir) ? fs.readdirSync(overlayDir) : [];
  const cssText = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';
  const promptText = fs.existsSync(promptPath) ? fs.readFileSync(promptPath, 'utf8') : '';
  const storeText = fs.existsSync(storePath) ? fs.readFileSync(storePath, 'utf8') : '';
  const devicePreviewText = fs.existsSync(devicePreviewPath) ? fs.readFileSync(devicePreviewPath, 'utf8') : '';
  const deviceToolbarText = fs.existsSync(deviceToolbarPath) ? fs.readFileSync(deviceToolbarPath, 'utf8') : '';
  const bottomSheetText = fs.existsSync(bottomSheetPath) ? fs.readFileSync(bottomSheetPath, 'utf8') : '';
  const actionSheetText = fs.existsSync(actionSheetPath) ? fs.readFileSync(actionSheetPath, 'utf8') : '';
  const workspaceTilesText = fs.existsSync(workspaceTilesPath) ? fs.readFileSync(workspaceTilesPath, 'utf8') : '';

  const allSourcePaths = collectSourceFiles(srcDir);
  const allSources = allSourcePaths.map((full) => ({
    name: path.relative(root, full),
    text: fs.readFileSync(full, 'utf8')
  }));

  const viewPaths = collectSourceFiles(viewsDir).filter((p) => p.endsWith('.tsx'));
  const archetypePaths = collectSourceFiles(archetypesDir).filter((p) => p.endsWith('.tsx'));
  const compositePaths = fs.existsSync(compDir)
    ? fs
        .readdirSync(compDir, { withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.tsx') && e.name !== 'VoucherSvg.tsx')
        .map((e) => path.join(compDir, e.name))
    : [];

  const targetEntries = [...viewPaths, ...archetypePaths, ...compositePaths].map((p) => ({
    name: path.relative(root, p),
    text: fs.readFileSync(p, 'utf8')
  }));

  const canonicalUiPrefix = path.join(srcDir, 'components/ui') + path.sep;
  const nonUiTsxEntries = allSourcePaths
    .filter((p) => p.endsWith('.tsx') && !p.endsWith('.d.ts') && !p.startsWith(canonicalUiPrefix))
    .map((p) => ({
      name: path.relative(root, p),
      text: fs.readFileSync(p, 'utf8')
    }));

  const styleTargetEntries = nonUiTsxEntries.filter(
    (e) => e.name.replace(/\\/g, '/') !== 'apps/h5-mobile/src/device/DevicePreview.tsx'
  );

  const overlayContainmentEntries = [
    ...collectSourceFiles(viewsDir),
    ...collectSourceFiles(compDir)
  ]
    .filter((p) => p.endsWith('.tsx'))
    .map((p) => ({
      name: path.relative(root, p),
      text: fs.readFileSync(p, 'utf8')
    }));

  const paletteEntries = [
    ...collectSourceFiles(viewsDir),
    ...collectSourceFiles(compDir),
    ...collectSourceFiles(qaDir)
  ]
    .filter((p) => p.endsWith('.tsx'))
    .map((p) => ({
      name: path.relative(root, p),
      text: fs.readFileSync(p, 'utf8')
    }));

  const mobileComponentFiles = [
    ...collectSourceFiles(mobileUiDir),
    ...collectSourceFiles(overlayDir)
  ]
    .filter((p) => p.endsWith('.tsx') && path.basename(p) !== 'index.ts')
    .map((p) => ({
      stem: path.basename(p, '.tsx'),
      relPath: path.relative(root, p)
    }));

  const profileText = fs.existsSync(profilePath) ? fs.readFileSync(profilePath, 'utf8') : '';
  const designMdPath = path.join(root, 'apps/h5-mobile/DESIGN.md');
  const designMdText = fs.existsSync(designMdPath) ? fs.readFileSync(designMdPath, 'utf8') : '';
  const catalogRailPath = path.join(compDir, 'MobileCatalogRail.tsx');
  const catalogRailText = fs.existsSync(catalogRailPath) ? fs.readFileSync(catalogRailPath, 'utf8') : '';
  const appShellPath = path.join(compDir, 'AppShell.tsx');
  const appShellText = fs.existsSync(appShellPath) ? fs.readFileSync(appShellPath, 'utf8') : '';

  const cssFiles = collectCssFiles(srcDir).map((full) => ({
    name: path.relative(root, full),
    text: fs.readFileSync(full, 'utf8')
  }));
  const allSourcesAndCss = [...allSources, ...cssFiles];

  const errors = [
    ...checkH1(contractObj),
    ...checkH2(appText, compFiles, overlayFiles),
    ...checkH3(cssText),
    ...checkH4(promptText),
    ...checkH5(storeText),
    ...checkH6(cssText),
    ...checkH7(devicePreviewText),
    ...checkH8(bottomSheetText, actionSheetText),
    ...checkH9(pkgObj, allSources),
    ...checkH10(targetEntries),
    ...checkH11(targetEntries, registryObj, root),
    ...checkH12(devicePreviewText, deviceToolbarText, profileText),
    ...checkH13(workspaceTilesText, registryObj, root),
    ...checkH14(nonUiTsxEntries),
    ...checkH15(styleTargetEntries, cssText),
    ...checkH16(overlayContainmentEntries),
    ...checkH17(tailwindConfigText, paletteEntries),
    ...checkH18(pkgObj, allSources, mobileComponentFiles),
    ...checkH19(designMdText, cssText),
    ...checkH20(registryObj, catalogRailText, root),
    ...checkH21(appShellText, cssText),
    ...checkH22(registryObj, allSources, root),
    ...checkH23(allSources),
    ...checkH24(cssText, allSourcesAndCss),
    ...checkH25(tailwindConfigText, allSources),
    ...checkH26(allSources),
    ...zone0Check.errors
  ];

  if (errors.length > 0) {
    errors.forEach((e) => console.error(`H5 HYGIENE VIOLATION: ${e}`));
    process.exit(1);
  }

  const zone0Summary = zone0Check.checked > 0 ? `, zone0=${zone0Check.checked} locked` : '';
  console.log(`PASS verify-h5-ui-hygiene (target=${root}, H1-H26 clean, targets=${targetEntries.length}, capabilities=${contractObj?.capabilities?.length ?? 0}, App.tsx=${appText.split(/\r?\n/).length} lines${zone0Summary})`);
}
