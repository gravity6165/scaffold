import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const TRANSACTIONAL_DOC_RE = /合同|订单|入库单|出库单|请购|采购单|结算|盘点|报销|开票/;
const LIST_COMPONENTS = ['<DataTable', '<DomainCrudPage', '<CrudWorkspace'];
const FORM_SHELL_COMPONENTS = ['<FormPageShell', '<StepWizardShell'];
const EXCLUDED_ROUTE_SEGMENTS = ['/templates/', '/new/', '/edit/', '/detail/', '/wizard/'];

function extractLineItems(row) {
  if (!row || typeof row !== 'object') {
    return null;
  }
  for (const key of ['lines', 'lineItems', 'items']) {
    if (Array.isArray(row[key])) {
      return row[key];
    }
  }
  return null;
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
            if (name === 'EditableSubTable' && stack.includes('Drawer')) {
              errors.push(`HARD GATE: <EditableSubTable> is strictly banned inside <Drawer> ancestor in ${normalizedPath}`);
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

export function validateDomainContracts(contracts = [], pageFiles = []) {
  const errors = [];
  const diskRoutes = new Set(pageFiles.map((f) => routePathFromPageFile(f.path)));
  for (const entry of contracts) {
    const fileLabel = entry.file || 'contract.json';
    const data = entry.data || {};
    const datasets = Array.isArray(data.domainDatasets) ? data.domainDatasets : [];
    const menus = Array.isArray(data.menus) ? data.menus : [];
    const waivers = new Set(Array.isArray(data.modelingWaivers) ? data.modelingWaivers : []);

    for (const ds of datasets) {
      const dsId = ds.id || ds.name || ds.label || 'unknown';
      const label = `${ds.label || ''} ${ds.name || ''} ${ds.title || ''}`.trim();
      const isTransactional = TRANSACTIONAL_DOC_RE.test(label);
      const isWaived = waivers.has(dsId) || waivers.has(ds.name) || waivers.has(ds.id);

      if (isTransactional && !isWaived) {
        if (!ds.entityKind) {
          errors.push(`${fileLabel} dataset "${dsId}" is a transactional doc missing entityKind`);
        } else if (ds.entityKind === 'master') {
          errors.push(`${fileLabel} dataset "${dsId}" is a transactional doc disguised as entityKind "master"`);
        }
        if (ds.cardinality !== '1:N') {
          errors.push(`${fileLabel} dataset "${dsId}" is a transactional doc with cardinality "${ds.cardinality || 'missing'}" (expected "1:N")`);
        }
        if (!ds.lineItemsSchema) {
          errors.push(`${fileLabel} dataset "${dsId}" is a transactional doc missing lineItemsSchema`);
        }
        const rows = Array.isArray(ds.seedRows)
          ? ds.seedRows
          : Array.isArray(ds.rows)
            ? ds.rows
            : [];
        if (rows.length > 0) {
          const hasMultiLineSeed = rows.some((row) => {
            const lines = extractLineItems(row);
            return Array.isArray(lines) && lines.length >= 2;
          });
          if (!hasMultiLineSeed) {
            errors.push(`${fileLabel} dataset "${dsId}" seed rows must include at least one document with >= 2 line items`);
          }
        }
      }

      if (ds.cardinality === '1:N' && !isWaived) {
        const linkedMenu = menus.find((m) => m.datasetId === dsId || (ds.route && m.path === ds.route));
        const baseRoute = (ds.route || (linkedMenu && linkedMenu.path) || '').replace(/\/+$/, '');
        const hasNewOrDetailDecl = Boolean(
          ds.newPath ||
          ds.editPath ||
          ds.detailPath ||
          (linkedMenu && (linkedMenu.newPath || linkedMenu.editPath || linkedMenu.detailPath)) ||
          (linkedMenu && Array.isArray(linkedMenu.subRoutes) && linkedMenu.subRoutes.some((r) => r.endsWith('/new') || r.endsWith('/edit') || r.endsWith('/detail')))
        );
        const hasNewPageOnDisk = baseRoute ? diskRoutes.has(`${baseRoute}/new`) : false;
        if (!hasNewOrDetailDecl && !hasNewPageOnDisk) {
          errors.push(`${fileLabel} dataset "${dsId}" has cardinality "1:N" but lacks full-page newPath/editPath/detailPath declaration or ${baseRoute || '/<entity>'}/new/page.tsx on disk (Drawer-only 1:N editing is banned)`);
        }
      }
    }
  }
  return errors;
}

function routePathFromPageFile(pagePath) {
  const normalized = pagePath.replace(/\\/g, '/');
  const marker = '/(admin)/';
  const idx = normalized.indexOf(marker);
  if (idx === -1) {
    return normalized;
  }
  const rel = normalized.slice(idx + marker.length);
  const withoutPage = rel.replace(/(?:^|\/)page\.tsx$/, '');
  return `/${withoutPage}`.replace(/\/+/g, '/');
}

function isExcludedRoute(routePath) {
  const padded = routePath.endsWith('/') ? routePath : `${routePath}/`;
  return EXCLUDED_ROUTE_SEGMENTS.some((seg) => padded.includes(seg));
}

export function validateCollectionRoots(contracts = [], pageFiles = []) {
  const errors = [];
  const collectionRoutes = new Set();

  for (const entry of contracts) {
    const data = entry.data || {};
    const menus = Array.isArray(data.menus) ? data.menus : [];
    const datasets = Array.isArray(data.domainDatasets) ? data.domainDatasets : [];
    const dsKindById = new Map();
    for (const ds of datasets) {
      if (ds.id && ds.entityKind) {
        dsKindById.set(ds.id, ds.entityKind);
      }
      if (ds.route && (ds.entityKind === 'collection_record' || ds.entityKind === 'document')) {
        collectionRoutes.add(ds.route);
      }
    }
    for (const menu of menus) {
      const kind = menu.entityKind || (menu.datasetId ? dsKindById.get(menu.datasetId) : undefined);
      if (menu.path && (kind === 'collection_record' || kind === 'document')) {
        collectionRoutes.add(menu.path);
      }
    }
  }

  for (const file of pageFiles) {
    const routePath = routePathFromPageFile(file.path);
    if (isExcludedRoute(routePath)) {
      continue;
    }
    if (!collectionRoutes.has(routePath)) {
      continue;
    }
    const hasList = LIST_COMPONENTS.some((tok) => file.content.includes(tok));
    const hasFormShell = FORM_SHELL_COMPONENTS.some((tok) => file.content.includes(tok));
    if (hasFormShell && !hasList) {
      errors.push(`Inverted collection root ${routePath} mounts a bare form shell without DataTable/DomainCrudPage/CrudWorkspace`);
    } else if (!hasList) {
      errors.push(`Collection root ${routePath} does not render DataTable, DomainCrudPage, or CrudWorkspace`);
    }
  }

  return errors;
}

export function validateNoSubTableInDrawer(tsxFiles = []) {
  const errors = [];
  for (const file of tsxFiles) {
    errors.push(...findEditableSubTableInsideDrawer(file.content, file.path.replace(/\\/g, '/')));
  }
  return errors;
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

function loadContracts(root) {
  const dir = path.join(root, 'contracts');
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results = [];
  for (const entry of fs.readdirSync(dir)) {
    if (!entry.endsWith('.json')) {
      continue;
    }
    const full = path.join(dir, entry);
    results.push({
      file: `contracts/${entry}`,
      data: JSON.parse(fs.readFileSync(full, 'utf8'))
    });
  }
  return results;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  if (process.argv.includes('--self-test')) {
    const flattenedErrs = validateDomainContracts([
      {
        file: 'probe-flattened.json',
        data: {
          domainDatasets: [
            {
              id: 'po-flat',
              label: '采购订单',
              cardinality: '1:1',
              seedRows: [{ id: 'PO-1', amount: 100 }]
            }
          ]
        }
      }
    ]);

    const relabeledErrs = validateDomainContracts([
      {
        file: 'probe-relabeled.json',
        data: {
          domainDatasets: [
            {
              id: 'inv-master',
              label: '入库单',
              entityKind: 'master',
              cardinality: '1:N',
              lineItemsSchema: { fields: ['sku', 'qty'] },
              newPath: '/inbound/new',
              seedRows: [{ id: 'IN-1', lines: [{ sku: 'A', qty: 1 }, { sku: 'B', qty: 2 }] }]
            }
          ]
        }
      }
    ]);

    const singleRowSeedErrs = validateDomainContracts([
      {
        file: 'probe-single-seed.json',
        data: {
          domainDatasets: [
            {
              id: 'exp-single',
              label: '报销单',
              entityKind: 'document',
              cardinality: '1:N',
              lineItemsSchema: { fields: ['item', 'amount'] },
              newPath: '/expenses/new',
              seedRows: [{ id: 'EXP-1', lines: [{ item: '车费', amount: 50 }] }]
            }
          ]
        }
      }
    ]);

    const drawerOnly1NErrs = validateDomainContracts([
      {
        file: 'probe-drawer-only-1n.json',
        data: {
          domainDatasets: [
            {
              id: 'so-drawer',
              label: '销售订单',
              route: '/sales-orders',
              entityKind: 'document',
              cardinality: '1:N',
              lineItemsSchema: { fields: ['sku', 'qty'] },
              seedRows: [{ id: 'SO-1', lines: [{ sku: 'A', qty: 1 }, { sku: 'B', qty: 2 }] }]
            }
          ]
        }
      }
    ]);

    const subtableInDrawerErrs = validateNoSubTableInDrawer([
      {
        path: 'apps/pc-admin/src/app/(admin)/sales-orders/page.tsx',
        content: '<Drawer open={true} onClose={() => setOpen(false)}><Card><EditableSubTable /></Card></Drawer>'
      }
    ]);

    const subtableAfterDrawerOk = validateNoSubTableInDrawer([
      {
        path: 'apps/pc-admin/src/app/(admin)/sales-orders/new/page.tsx',
        content: '<Drawer open={false} /><FormPageShell><EditableSubTable /></FormPageShell>'
      }
    ]);

    const invertedRootErrs = validateCollectionRoots(
      [
        {
          file: 'probe-root.json',
          data: {
            menus: [{ path: '/orders', entityKind: 'document' }]
          }
        }
      ],
      [
        {
          path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
          content: 'export default function Page() { return <FormPageShell title="订单" />; }'
        }
      ]
    );

    const validContractErrs = validateDomainContracts([
      {
        file: 'probe-valid.json',
        data: {
          domainDatasets: [
            {
              id: 'po-valid',
              label: '采购订单',
              entityKind: 'document',
              cardinality: '1:N',
              newPath: '/orders/new',
              editPath: '/orders/edit',
              detailPath: '/orders/detail',
              lineItemsSchema: { fields: ['sku', 'qty'] },
              seedRows: [
                {
                  id: 'PO-1',
                  lines: [
                    { sku: 'A', qty: 2 },
                    { sku: 'B', qty: 5 }
                  ]
                }
              ]
            },
            {
              id: 'contract-waived',
              label: '合同',
              cardinality: '1:1'
            }
          ],
          modelingWaivers: ['contract-waived']
        }
      }
    ]);

    const validRootErrs = validateCollectionRoots(
      [
        {
          file: 'probe-valid-root.json',
          data: {
            menus: [{ path: '/orders', entityKind: 'collection_record' }]
          }
        }
      ],
      [
        {
          path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
          content: 'export default function Page() { return <DataTable rows={[]} />; }'
        },
        {
          path: 'apps/pc-admin/src/app/(admin)/orders/new/page.tsx',
          content: 'export default function Page() { return <FormPageShell title="新建订单" />; }'
        }
      ]
    );

    const ok =
      flattenedErrs.some((e) => e.includes('entityKind')) &&
      flattenedErrs.some((e) => e.includes('1:N')) &&
      flattenedErrs.some((e) => e.includes('lineItemsSchema')) &&
      relabeledErrs.some((e) => e.includes('disguised as entityKind "master"')) &&
      singleRowSeedErrs.some((e) => e.includes('>= 2 line items')) &&
      drawerOnly1NErrs.some((e) => e.includes('Drawer-only 1:N editing is banned')) &&
      subtableInDrawerErrs.some((e) => e.includes('HARD GATE') && e.includes('EditableSubTable')) &&
      subtableAfterDrawerOk.length === 0 &&
      invertedRootErrs.some((e) => e.includes('Inverted collection root')) &&
      validContractErrs.length === 0 &&
      validRootErrs.length === 0;

    if (!ok) {
      console.error('SELF-TEST FAILED: verify-domain-model missed expected probes', {
        flattenedErrs,
        relabeledErrs,
        singleRowSeedErrs,
        drawerOnly1NErrs,
        subtableInDrawerErrs,
        subtableAfterDrawerOk,
        invertedRootErrs,
        validContractErrs,
        validRootErrs
      });
      process.exit(1);
    }

    console.log('SELF-TEST PASSED: verify-domain-model caught flattened 1:1 doc, relabeled master, single-row seed, Drawer-only 1:N dataset, <Drawer><EditableSubTable /></Drawer>, inverted collection root, and passed valid fixtures');
    process.exit(0);
  }

  const root = process.cwd();
  const contracts = loadContracts(root);
  const pageFiles = collectPageFiles(path.join(root, 'apps/pc-admin/src/app/(admin)'));
  const pcSrcTsxFiles = collectTsxFiles(path.join(root, 'apps/pc-admin/src'));
  const errors = [
    ...validateDomainContracts(contracts, pageFiles),
    ...validateCollectionRoots(contracts, pageFiles),
    ...validateNoSubTableInDrawer(pcSrcTsxFiles)
  ];

  if (errors.length > 0) {
    errors.forEach((e) => console.error(`DOMAIN MODEL VIOLATION: ${e}`));
    process.exit(1);
  }

  console.log(`PASS verify-domain-model (${contracts.length} contracts, ${pageFiles.length} pages, ${pcSrcTsxFiles.length} TSX files validated)`);
}
