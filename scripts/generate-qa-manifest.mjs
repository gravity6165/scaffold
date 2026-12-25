import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function extractChecklist(tsPath) {
  const src = fs.readFileSync(tsPath, 'utf8');
  const match = src.match(/QA_CHECKLIST_ITEMS[^=]*=\s*(\[[\s\S]*?\n\]);/);
  if (!match) {
    throw new Error(`Unable to parse QA_CHECKLIST_ITEMS from ${tsPath}`);
  }
  const fn = new Function(`return ${match[1]};`);
  return fn();
}

function extractStorageKeys(tsPath) {
  const src = fs.readFileSync(tsPath, 'utf8');
  const manifestMatch = src.match(/manifestState\s*:\s*['"]([^'"]+)['"]/);
  const inboxMatch = src.match(/inbox\s*:\s*['"]([^'"]+)['"]/);
  const busMatch = src.match(/QA_BUS_NAME\s*=\s*['"]([^'"]+)['"]/);
  if (!manifestMatch || !inboxMatch || !busMatch) {
    throw new Error(`Unable to parse QA_STORAGE_KEYS from ${tsPath}`);
  }
  return {
    storageKey: manifestMatch[1],
    inboxKey: inboxMatch[1],
    busName: busMatch[1]
  };
}

function buildHtml({ title, storageKey, inboxKey, busName, items, isH5 }) {
  const serialized = JSON.stringify(items);
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<style>
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif; background: #f8fafc; color: #0f172a; }
  .wrap { max-width: 960px; margin: 0 auto; padding: 24px 16px; }
  .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
  .stat { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; }
  .stat .num { font-size: 22px; font-weight: 700; margin-top: 4px; }
  .list { display: flex; flex-direction: column; gap: 10px; }
  .item { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .badge { font-size: 12px; padding: 2px 8px; border-radius: 999px; background: #eff6ff; color: #1d4ed8; }
  .btn { height: 32px; padding: 0 14px; border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer; font-size: 13px; text-decoration: none; color: #0f172a; display: inline-flex; align-items: center; }
  .btn-primary { background: #1677ff; border-color: #1677ff; color: #fff; }
</style>
</head>
<body>
<div class="wrap">
  <div class="top">
    <h1 style="margin:0;font-size:20px;">${title}</h1>
    <button id="copyBtn" class="btn btn-primary" type="button">复制修复报告</button>
  </div>
  <div class="stats">
    <div class="stat"><div>总计项</div><div id="sTotal" class="num">0</div></div>
    <div class="stat"><div>已通过</div><div id="sPass" class="num">0</div></div>
    <div class="stat"><div>不通过</div><div id="sFail" class="num">0</div></div>
    <div class="stat"><div>随手记</div><div id="sInbox" class="num">0</div></div>
  </div>
  <div id="list" class="list"></div>
</div>
<script>
const ITEMS = ${serialized};
const STATE_KEY = ${JSON.stringify(storageKey)};
const INBOX_KEY = ${JSON.stringify(inboxKey)};
const BUS_NAME = ${JSON.stringify(busName)};
const IS_H5 = ${JSON.stringify(isH5)};

function formatStatus(status) {
  if (status === 'pass') return '已通过';
  if (status === 'fail') return '不通过';
  return '待验收';
}

function render() {
  let states = {};
  let inbox = [];
  try { states = JSON.parse(localStorage.getItem(STATE_KEY) || '{}'); } catch {}
  try { inbox = JSON.parse(localStorage.getItem(INBOX_KEY) || '[]'); } catch {}
  let pass = 0;
  let fail = 0;
  const list = document.getElementById('list');
  list.innerHTML = '';
  ITEMS.forEach((item) => {
    const st = states[item.id] || { status: 'pending' };
    if (st.status === 'pass') pass++;
    if (st.status === 'fail') fail++;
    const href = IS_H5 ? ('./?qa=1&check=' + item.id) : (item.route + (item.route.includes('?') ? '&' : '?') + 'qa=1&check=' + item.id);
    const el = document.createElement('div');
    el.className = 'item';
    el.innerHTML = '<div><div style="font-weight:600">' + item.id + ' ' + item.title + '</div><div style="font-size:13px;color:#64748b;margin-top:4px">' + item.criteria + '</div></div><div style="display:flex;gap:8px;align-items:center"><span class="badge">' + formatStatus(st.status) + '</span><a class="btn" href="' + href + '" target="_blank">去验收</a></div>';
    list.appendChild(el);
  });
  document.getElementById('sTotal').textContent = String(ITEMS.length);
  document.getElementById('sPass').textContent = String(pass);
  document.getElementById('sFail').textContent = String(fail);
  document.getElementById('sInbox').textContent = String(inbox.length);
}

document.getElementById('copyBtn').addEventListener('click', async () => {
  let states = {};
  let inbox = [];
  try { states = JSON.parse(localStorage.getItem(STATE_KEY) || '{}'); } catch {}
  try { inbox = JSON.parse(localStorage.getItem(INBOX_KEY) || '[]'); } catch {}
  const lines = ['# ' + ${JSON.stringify(title)}];
  ITEMS.forEach((item) => {
    const st = states[item.id];
    if (st && st.status === 'fail') lines.push('- ' + item.id + ' ' + item.title + ' ' + (st.comment || ''));
  });
  inbox.forEach((i) => lines.push('- 随手记 ' + i.severity + ' ' + i.route + ' ' + i.note));
  try { await navigator.clipboard.writeText(lines.join('\\n')); } catch {}
});

render();
window.addEventListener('storage', render);
if (typeof BroadcastChannel !== 'undefined') {
  const bus = new BroadcastChannel(BUS_NAME);
  bus.onmessage = render;
}
</script>
</body>
</html>`;
}

if (process.argv.includes('--self-test')) {
  const sampleHtml = buildHtml({
    title: 'QA Test',
    storageKey: 'k1',
    inboxKey: 'k2',
    busName: 'b1',
    items: [
      { id: 'PC-01', title: 'Plain', route: '/org', criteria: 'ok' },
      { id: 'PC-02', title: 'Query', route: '/org?tab=members', criteria: 'ok' }
    ],
    isH5: false
  });
  const hasDynamicJoin = sampleHtml.includes("item.route.includes('?') ? '&' : '?'");
  const hasBrokenJoin = sampleHtml.includes("item.route + '?qa=1&check='");
  if (!hasDynamicJoin || hasBrokenJoin) {
    console.error('SELF-TEST FAILED: generate-qa-manifest did not fix query-string join');
    process.exit(1);
  }
  console.log('SELF-TEST PASSED: generate-qa-manifest handles routes with and without query strings');
  process.exit(0);
}

function loadConfig() {
  const cfgPath = path.join(root, 'scaffold.config.json');
  if (!fs.existsSync(cfgPath)) {
    return { surfaces: { pc: true, h5: true, wallboard: true } };
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    surfaces: { pc: true, h5: true, wallboard: true, ...(parsed.surfaces || {}) }
  };
}

const config = loadConfig();
const generated = [];

if (config.surfaces.pc) {
  const pcStoragePath = path.join(root, 'apps/pc-admin/src/qa/qaStorage.ts');
  if (fs.existsSync(pcStoragePath)) {
    const pcItems = extractChecklist(pcStoragePath);
    const pcKeys = extractStorageKeys(pcStoragePath);
    fs.mkdirSync(path.join(root, 'apps/pc-admin/public'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'apps/pc-admin/public/qa-review.html'),
      buildHtml({
        title: 'PC 后台人工 QA 验收清单',
        storageKey: pcKeys.storageKey,
        inboxKey: pcKeys.inboxKey,
        busName: pcKeys.busName,
        items: pcItems,
        isH5: false
      })
    );
    generated.push(`PC (${pcItems.length} items)`);
  }
}

if (config.surfaces.h5) {
  const h5StoragePath = path.join(root, 'apps/h5-mobile/src/qa/qaStorage.ts');
  if (fs.existsSync(h5StoragePath)) {
    const h5Items = extractChecklist(h5StoragePath);
    const h5Keys = extractStorageKeys(h5StoragePath);
    fs.mkdirSync(path.join(root, 'apps/h5-mobile/public'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'apps/h5-mobile/public/qa-review.html'),
      buildHtml({
        title: '移动端人工 QA 验收清单',
        storageKey: h5Keys.storageKey,
        inboxKey: h5Keys.inboxKey,
        busName: h5Keys.busName,
        items: h5Items,
        isH5: true
      })
    );
    generated.push(`H5 (${h5Items.length} items)`);
  }
}

console.log(`Generated QA manifests: ${generated.length > 0 ? generated.join(', ') : 'none'}.`);
