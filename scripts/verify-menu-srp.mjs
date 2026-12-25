import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function checkMenuSrp(contract) {
  const errors = [];
  const seenPaths = new Set();
  for (const menu of contract.menus || []) {
    if (seenPaths.has(menu.path)) {
      errors.push(`Duplicate menu route detected: ${menu.path}`);
    }
    seenPaths.add(menu.path);
    if (menu.name.includes('与') || menu.name.includes('及') || menu.name.includes('/')) {
      errors.push(`Composite non-SRP menu title detected: ${menu.name}`);
    }
  }
  return errors;
}

export function checkSingleTablePerPage(pageFiles = []) {
  const errors = [];
  for (const file of pageFiles) {
    const normalized = file.path.replace(/\\/g, '/');
    if (normalized.includes('/templates/')) {
      continue;
    }
    const matches = file.content.match(/<DataTable(?=[\s>/])/g) || [];
    if (matches.length >= 2) {
      const hasTabIsolation =
        /\bactiveTab\b/.test(file.content) ||
        /\bsetTab\b/.test(file.content) ||
        /<Tabs(?=[\s>/])/.test(file.content);
      if (!hasTabIsolation) {
        errors.push(`Multiple DataTable instances (${matches.length}) without Tab isolation in ${normalized}`);
      }
    }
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

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  if (process.argv.includes('--self-test')) {
    const errs = checkMenuSrp({
      menus: [
        { path: '/org', name: '组织与用户管理' },
        { path: '/org', name: '重复路由' }
      ]
    });
    const multiTableBad = checkSingleTablePerPage([
      {
        path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
        content: '<div><DataTable rows={[]} /><DataTable rows={[]} /></div>'
      }
    ]);
    const multiTableGood = checkSingleTablePerPage([
      {
        path: 'apps/pc-admin/src/app/(admin)/orders/page.tsx',
        content: '<div><Tabs value={activeTab} /><DataTable rows={[]} /><DataTable rows={[]} /></div>'
      },
      {
        path: 'apps/pc-admin/src/app/(admin)/templates/showcase/page.tsx',
        content: '<div><DataTable rows={[]} /><DataTable rows={[]} /></div>'
      }
    ]);
    if (errs.length < 2 || multiTableBad.length !== 1 || multiTableGood.length !== 0) {
      console.error('SELF-TEST FAILED: verify-menu-srp missed injected violations', {
        errs,
        multiTableBad,
        multiTableGood
      });
      process.exit(1);
    }
    console.log('SELF-TEST PASSED: verify-menu-srp caught duplicate/composite menus and unisolated multi-DataTable page');
    process.exit(0);
  }

  const root = process.cwd();
  const contract = JSON.parse(
    fs.readFileSync(path.join(root, 'contracts/dual-end-contract.json'), 'utf8')
  );
  const pageFiles = collectPageFiles(path.join(root, 'apps/pc-admin/src/app/(admin)'));
  const errors = [
    ...checkMenuSrp(contract),
    ...checkSingleTablePerPage(pageFiles)
  ];
  if (errors.length > 0) {
    errors.forEach((e) => console.error(`MENU SRP VIOLATION: ${e}`));
    process.exit(1);
  }
  console.log(`PASS verify-menu-srp (${contract.menus.length} menus, ${pageFiles.length} pages single-table clean)`);
}
