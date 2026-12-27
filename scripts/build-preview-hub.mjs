import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDirArg = process.argv[2] || path.join(root, 'dist-hub');
const blindDir = path.join(root, 'overnight-lab', 'blind-tests');

function loadInstances() {
  const entries = [
    {
      id: 'baseline',
      title: '基线脚手架（Baseline）',
      pcHref: './baseline/',
      h5Href: './baseline/h5/',
      domain: '核心参照'
    }
  ];
  if (fs.existsSync(blindDir)) {
    for (const file of fs.readdirSync(blindDir).filter((f) => f.endsWith('.blueprint.json')).sort()) {
      const bp = JSON.parse(fs.readFileSync(path.join(blindDir, file), 'utf8'));
      const slug = bp.id || file.replace(/\.blueprint\.json$/, '');
      entries.push({
        id: slug,
        title: bp.shortName || bp.name || slug,
        pcHref: `./${slug}/`,
        h5Href: `./${slug}/h5/`,
        domain: bp.domain?.industry || '盲测实例'
      });
    }
  }
  return entries;
}

function renderHubHtml(items) {
  const cards = items
    .map(
      (item) => `
      <article class="card">
        <div class="meta">
          <span class="tag">${item.domain}</span>
          <code>${item.id}</code>
        </div>
        <h2>${item.title}</h2>
        <div class="links">
          <a href="${item.pcHref}" target="_blank" rel="noopener noreferrer">打开 PC 管理端</a>
          <a class="secondary" href="${item.h5Href}" target="_blank" rel="noopener noreferrer">打开 H5 移动端</a>
        </div>
      </article>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Demo Factory 预览中心</title>
    <style>
      body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif; background: #f5f6f8; color: #1f2937; }
      main { max-width: 1120px; margin: 0 auto; padding: 32px 24px 48px; }
      h1 { margin: 0 0 8px; font-size: 24px; }
      .sub { margin: 0 0 24px; color: #64748b; font-size: 14px; }
      .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
      .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; display: flex; flex-direction: column; gap: 12px; }
      .meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: #64748b; }
      .tag { background: #eef2ff; color: #3730a3; padding: 2px 8px; border-radius: 999px; }
      .card h2 { margin: 0; font-size: 16px; }
      .links { display: flex; gap: 8px; margin-top: auto; }
      .links a { flex: 1; text-align: center; text-decoration: none; padding: 8px 10px; border-radius: 6px; font-size: 13px; background: #1d4ed8; color: #fff; }
      .links a.secondary { background: #f1f5f9; color: #0f172a; }
    </style>
  </head>
  <body>
    <main>
      <h1>Demo Factory 双端预览中心</h1>
      <p class="sub">共 ${items.length} 个实例（含 baseline 基线与盲测实例），所有链接默认在新标签页打开。</p>
      <section class="grid">${cards}</section>
    </main>
  </body>
</html>
`;
}

const items = loadInstances();
fs.mkdirSync(outDirArg, { recursive: true });
const outFile = path.join(outDirArg, 'index.html');
fs.writeFileSync(outFile, renderHubHtml(items), 'utf8');
console.log(`PREVIEW HUB GENERATED: ${outFile} (${items.length} instances)`);
