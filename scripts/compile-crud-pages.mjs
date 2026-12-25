import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const configPath = path.join(root, 'scaffold.config.json');
const config = fs.existsSync(configPath)
  ? JSON.parse(fs.readFileSync(configPath, 'utf8'))
  : {};

const contractRel = config.contractPath || 'contracts/dual-end-contract.json';
const contractPath = path.join(root, contractRel);
if (!fs.existsSync(contractPath)) {
  console.error(`Contract file not found: ${contractRel}`);
  process.exit(1);
}

const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
const menus = Array.isArray(contract.menus) ? contract.menus : [];
const datasets = Array.isArray(contract.domainDatasets) ? contract.domainDatasets : [];
const datasetById = new Map(datasets.map((d) => [d.id, d]));
const bespokeRoutes = new Set(Array.isArray(config.bespokeRoutes) ? config.bespokeRoutes : []);
const appAdminRoot = path.join(root, config.appAdminRoot || 'apps/pc-admin/src/app/(admin)');
const crudComponentImport = config.crudComponentImport || '@/components/archetypes/DomainCrudPage';
const crudComponentName = config.crudComponentName || 'DomainCrudPage';
const masterDetailImport = config.masterDetailImport || '@/components/archetypes/DomainMasterDetailPage';
const masterDetailName = config.masterDetailName || 'DomainMasterDetailPage';

let createdListCount = 0;
let createdFullPageCount = 0;
let skippedCount = 0;

function writeIfNotBespoke(routePath, code) {
  if (bespokeRoutes.has(routePath)) {
    return false;
  }
  const relRoute = String(routePath || '').replace(/^\/+/, '');
  if (!relRoute) {
    return false;
  }
  const targetDir = path.join(appAdminRoot, relRoute);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'page.tsx'), code, 'utf8');
  return true;
}

for (const menu of menus) {
  if (menu.mode !== 'crud' || bespokeRoutes.has(menu.path)) {
    skippedCount += 1;
    continue;
  }
  const relRoute = String(menu.path || '').replace(/^\/+/, '');
  if (!relRoute) {
    skippedCount += 1;
    continue;
  }
  const linkedDs = menu.datasetId ? datasetById.get(menu.datasetId) : null;
  const isOneToN = menu.cardinality === '1:N' || (linkedDs && linkedDs.cardinality === '1:N');
  const cleanBase = `/${relRoute}`;
  const newRoute = isOneToN ? (menu.newPath || (linkedDs && linkedDs.newPath) || `${cleanBase}/new`) : '';
  const editRoute = isOneToN ? (menu.editPath || (linkedDs && linkedDs.editPath) || `${cleanBase}/edit`) : '';
  const detailRoute = isOneToN ? (menu.detailPath || (linkedDs && linkedDs.detailPath) || `${cleanBase}/detail`) : '';
  const baseName = String(menu.id).replace(/[^A-Za-z0-9]/g, '_');
  const readOnlyAttr = menu.readOnly ? ' readOnly={true}' : '';
  const navAttrs = isOneToN
    ? ` newHref="${newRoute}" editBaseHref="${editRoute}" detailBaseHref="${detailRoute}"`
    : '';
  const listCode = `'use client';

import { ${crudComponentName} } from '${crudComponentImport}';

export default function Page_${baseName}() {
  return <${crudComponentName} menuId="${menu.id}"${readOnlyAttr}${navAttrs} />;
}
`;
  if (writeIfNotBespoke(menu.path, listCode)) {
    createdListCount += 1;
  }

  if (isOneToN) {
    const newCode = `'use client';

import { ${masterDetailName} } from '${masterDetailImport}';

export default function Page_${baseName}_New() {
  return <${masterDetailName} menuId="${menu.id}" mode="new" />;
}
`;
    const editCode = `'use client';

import { ${masterDetailName} } from '${masterDetailImport}';

export default function Page_${baseName}_Edit() {
  return <${masterDetailName} menuId="${menu.id}" mode="edit" />;
}
`;
    const detailCode = `'use client';

import { ${masterDetailName} } from '${masterDetailImport}';

export default function Page_${baseName}_Detail() {
  return <${masterDetailName} menuId="${menu.id}" mode="detail" />;
}
`;
    if (writeIfNotBespoke(newRoute, newCode)) {
      createdFullPageCount += 1;
    }
    if (writeIfNotBespoke(editRoute, editCode)) {
      createdFullPageCount += 1;
    }
    if (writeIfNotBespoke(detailRoute, detailCode)) {
      createdFullPageCount += 1;
    }
  }
}

console.log(`Compiled ${createdListCount} CRUD list pages and ${createdFullPageCount} 1:N full-page new/edit/detail pages (skipped ${skippedCount} bespoke routes).`);
