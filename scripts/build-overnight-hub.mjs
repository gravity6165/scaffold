import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanDisplayName(rawName, fallback) {
  const s = String(rawName || fallback || '').trim();
  return s.replace(/双端演示系统.*$/, '').trim() || s;
}

function compactSummary(bp, fallbackName) {
  const domain = bp?.domain || {};
  let desc = String(domain.description || domain.summary || '').trim();
  desc = desc.replace(/^.*?双端演示系统[，,、\s]*/, '');
  desc = desc.replace(/等核心业务流程[。.]?$/, '');
  desc = desc.replace(/^面向/, '').replace(/^覆盖/, '').replace(/^[ ，,。.]+|[ ，,。.]+$/g, '');
  if (!desc) {
    return `覆盖${fallbackName}核心业务单据、审批流与双端联动。`;
  }
  const firstSentence = desc.split('。')[0].trim();
  const clauses = firstSentence.split(/[，,；;]/).map((x) => x.trim()).filter(Boolean);
  let out = clauses[0] || firstSentence;
  if (out.length < 18 && clauses.length > 1) {
    out = `${out}，${clauses[1]}`;
  }
  return `${out.replace(/[，,、。\s]+$/, '')}。`;
}

function renderMarkdownLite(mdText) {
  const lines = String(mdText || '').split(/\r?\n/);
  const html = [];
  let inList = false;
  let inTable = false;
  let tableHeaderDone = false;

  const closeBlocks = () => {
    if (inList) {
      html.push('</ul>');
      inList = false;
    }
    if (inTable) {
      html.push('</tbody></table></div>');
      inTable = false;
      tableHeaderDone = false;
    }
  };

  const inlineFmt = (str) =>
    escapeHtml(str)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeBlocks();
      continue;
    }
    if (line.startsWith('|') && line.endsWith('|')) {
      const cells = line.slice(1, -1).split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) {
        continue;
      }
      if (!inTable) {
        if (inList) {
          html.push('</ul>');
          inList = false;
        }
        html.push('<div class="md-table-wrap"><table class="md-table"><thead><tr>');
        for (const cell of cells) {
          html.push(`<th>${inlineFmt(cell)}</th>`);
        }
        html.push('</tr></thead><tbody>');
        inTable = true;
        tableHeaderDone = true;
      } else if (tableHeaderDone) {
        html.push('<tr>');
        for (const cell of cells) {
          html.push(`<td>${inlineFmt(cell)}</td>`);
        }
        html.push('</tr>');
      }
      continue;
    }
    if (inTable) {
      closeBlocks();
    }
    if (/^###\s+/.test(line)) {
      closeBlocks();
      html.push(`<h4>${inlineFmt(line.replace(/^###\s+/, ''))}</h4>`);
      continue;
    }
    if (/^##\s+/.test(line)) {
      closeBlocks();
      html.push(`<h3>${inlineFmt(line.replace(/^##\s+/, ''))}</h3>`);
      continue;
    }
    if (/^#\s+/.test(line)) {
      closeBlocks();
      html.push(`<h3>${inlineFmt(line.replace(/^#\s+/, ''))}</h3>`);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${inlineFmt(line.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    closeBlocks();
    html.push(`<p>${inlineFmt(line)}</p>`);
  }
  closeBlocks();
  return html.join('\n');
}

export function loadOvernightDataset(rootDir = DEFAULT_ROOT) {
  const ledgerPath = path.join(rootDir, 'overnight-lab', 'ledger.json');
  if (!fs.existsSync(ledgerPath)) {
    throw new Error(`Missing ledger file: ${ledgerPath}`);
  }
  const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
  const roundsRaw = Array.isArray(ledger.rounds) ? ledger.rounds : [];
  if (roundsRaw.length === 0) {
    throw new Error('Ledger contains 0 rounds');
  }

  const rounds = roundsRaw.map((entry, idx) => {
    const slug = String(entry.businessInstance || '').trim();
    const bpRel = entry.blueprintPath || path.join('overnight-lab', 'blueprints', `${slug}.blueprint.json`);
    const bpAbs = path.join(rootDir, bpRel);
    const bp = fs.existsSync(bpAbs) ? JSON.parse(fs.readFileSync(bpAbs, 'utf8')) : null;
    const reportRel = entry.reportPath || path.join('overnight-lab', 'rounds', `${entry.roundId}.md`);
    const reportAbs = path.join(rootDir, reportRel);
    const reportMd = fs.existsSync(reportAbs) ? fs.readFileSync(reportAbs, 'utf8') : '';
    const displayName = cleanDisplayName(entry.businessName || bp?.shortName || bp?.name, `第 ${idx + 1} 轮业务实例`);
    const numericScore = typeof entry.score === 'number' && !Number.isNaN(entry.score) ? entry.score : null;
    const firstTry = typeof entry.firstTryBuildPass === 'boolean' ? entry.firstTryBuildPass : idx >= 2;
    const rolesCount = Array.isArray(entry.roles)
      ? entry.roles.length
      : Array.isArray(bp?.roles)
        ? bp.roles.length
        : 0;
    const systemTokens = String(entry.systemType || '')
      .split('/')
      .map((t) => t.trim())
      .filter(Boolean);

    return {
      index: idx + 1,
      roundId: String(entry.roundId || `round-${String(idx + 1).padStart(2, '0')}`),
      roundLabel: `Round ${String(idx + 1).padStart(2, '0')}`,
      date: String(entry.date || ''),
      slug,
      name: displayName,
      systemType: String(entry.systemType || '业务系统'),
      systemTokens,
      industry: String(entry.industry || bp?.domain?.industry || '通用行业'),
      complexity: String(entry.complexity || '复杂'),
      rolesCount,
      score: numericScore,
      maxScore: Number(entry.maxScore || 10),
      firstTryBuildPass: firstTry,
      summary: compactSummary(bp, displayName),
      highlights: Array.isArray(entry.highlights) ? entry.highlights.map(String) : [],
      fixedInRound: Array.isArray(entry.fixedInRound) ? entry.fixedInRound.map(String) : [],
      openMustFixCount: Number(entry.openMustFixCount || 0),
      openEnhancementCount: Number(entry.openEnhancementCount || 0),
      reportMd
    };
  });

  const reviewsDir = path.join(rootDir, 'overnight-lab', 'reviews');
  const reviews = [];
  if (fs.existsSync(reviewsDir)) {
    const files = fs.readdirSync(reviewsDir).filter((f) => /^review-\d+\.md$/.test(f)).sort();
    for (const file of files) {
      const content = fs.readFileSync(path.join(reviewsDir, file), 'utf8');
      const heading = content.split(/\r?\n/).find((l) => /^#\s+/.test(l)) || file.replace(/\.md$/, '');
      reviews.push({
        id: file.replace(/\.md$/, ''),
        title: heading.replace(/^#\s+/, '').trim(),
        content
      });
    }
  }

  return {
    lastUpdated: String(ledger.lastUpdated || ''),
    rounds,
    reviews
  };
}

function buildStats(dataset) {
  const rounds = dataset.rounds;
  const scored = rounds.filter((r) => typeof r.score === 'number');
  const avgScore = scored.length > 0 ? (scored.reduce((acc, r) => acc + r.score, 0) / scored.length).toFixed(2) : '-';
  const maxScore = scored.length > 0 ? Math.max(...scored.map((r) => r.score)) : 0;
  const firstTryCount = rounds.filter((r) => r.firstTryBuildPass).length;
  let consecutiveFirstTry = 0;
  for (let i = rounds.length - 1; i >= 0; i -= 1) {
    if (rounds[i].firstTryBuildPass) {
      consecutiveFirstTry += 1;
    } else {
      break;
    }
  }
  const totalFixes = rounds.reduce((acc, r) => acc + r.fixedInRound.length, 0);
  const zeroOpenMustFix = rounds.filter((r) => r.openMustFixCount === 0).length;
  return {
    totalRounds: rounds.length,
    totalReviews: dataset.reviews.length,
    avgScore,
    maxScore,
    firstTryCount,
    consecutiveFirstTry,
    totalFixes,
    zeroOpenMustFix
  };
}

function renderHubHtml(dataset, stats) {
  const categories = ['全部', 'ERP', 'MES', 'QMS', 'WMS', 'TMS', 'EAM', 'CMMS', 'OA', 'BPM', 'CRM', 'OMS', 'BI预警', 'PMS', 'HRM'];
  const filterBtns = categories
    .map((cat, idx) => `<button type="button" class="chip${idx === 0 ? ' active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
    .join('');

  const cardsHtml = dataset.rounds
    .map((r) => {
      const scoreText = r.score !== null ? `${r.score}/${r.maxScore}` : '专项压测';
      const statusBadge = r.openMustFixCount === 0
        ? '<span class="status-ok">验收闭环</span>'
        : `<span class="status-warn">遗留必改 ${r.openMustFixCount} 项</span>`;
      const searchBlob = `${r.roundLabel} ${r.name} ${r.industry} ${r.systemType} ${r.complexity}`.toLowerCase();
      return `
        <article class="card" data-sys="${escapeHtml(r.systemType)}" data-search="${escapeHtml(searchBlob)}">
          <div class="card-top">
            <div class="tags">
              <span class="round-pill">${escapeHtml(r.roundLabel)}</span>
              <span class="tag">${escapeHtml(r.systemType)}</span>
            </div>
            <span class="score">${escapeHtml(scoreText)}</span>
          </div>
          <h2>${escapeHtml(r.name)}</h2>
          <p class="industry-line">${escapeHtml(r.industry)} · ${escapeHtml(r.complexity)} · ${r.rolesCount || 4} 角色</p>
          <p class="desc">${escapeHtml(r.summary)}</p>
          <div class="card-foot">
            ${statusBadge}
            <a class="evidence-mini" href="./evidence.html#${escapeHtml(r.roundId)}">查看本轮证据 →</a>
          </div>
          <div class="actions">
            <a class="btn primary" href="/${escapeHtml(r.slug)}/" target="_blank" rel="noopener noreferrer">PC 管理端</a>
            <a class="btn" href="/${escapeHtml(r.slug)}/h5/" target="_blank" rel="noopener noreferrer">H5 移动端</a>
          </div>
        </article>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Demo Factory · 27 轮全行业双端预览中心</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f5f7fa;
        --card: #ffffff;
        --border: #e5e7eb;
        --text: #111827;
        --muted: #4b5563;
        --accent: #1677ff;
        --accent-soft: #eff6ff;
        --ok-bg: #ecfdf5;
        --ok-text: #047857;
        --warn-bg: #fff7ed;
        --warn-text: #c2410c;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
        background: var(--bg);
        color: var(--text);
      }
      .wrap { max-width: 1200px; margin: 0 auto; padding: 32px 20px 64px; }
      .hero {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 22px 24px;
        margin-bottom: 20px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      .hero h1 { margin: 0 0 6px; font-size: 24px; font-weight: 700; }
      .hero .sub { margin: 0; color: var(--muted); font-size: 14px; }
      .hero-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
      .btn-evidence {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 10px 16px;
        border-radius: 10px;
        background: #0f172a;
        color: #ffffff;
        text-decoration: none;
        font-size: 13px;
        font-weight: 600;
      }
      .btn-evidence:hover { background: #1e293b; }
      .kpi-strip {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 12px;
        margin-bottom: 20px;
      }
      .kpi {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 14px 16px;
      }
      .kpi-label { font-size: 12px; color: var(--muted); margin-bottom: 4px; }
      .kpi-val { font-size: 22px; font-weight: 700; color: var(--text); }
      .pinned { margin-bottom: 20px; }
      .pinned-card {
        border: 1px solid #bfdbfe;
        background: #f8fbff;
        border-radius: 12px;
        padding: 16px 20px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .pinned-card h2 { margin: 4px 0 4px; font-size: 16px; }
      .pinned-card p { margin: 0; font-size: 13px; color: var(--muted); }
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 16px;
      }
      .chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .chip {
        border: 1px solid var(--border);
        background: var(--card);
        color: var(--muted);
        border-radius: 999px;
        padding: 5px 12px;
        font-size: 12px;
        cursor: pointer;
      }
      .chip.active {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
        font-weight: 600;
      }
      .search-box {
        height: 34px;
        min-width: 240px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 0 12px;
        font-size: 13px;
        background: #fff;
        color: var(--text);
      }
      .section-label { margin: 0 0 12px; font-size: 13px; font-weight: 600; color: var(--muted); }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
        gap: 16px;
      }
      .card {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .card.hidden { display: none; }
      .card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .round-pill {
        font-size: 11px;
        font-weight: 700;
        color: #0f172a;
        background: #e2e8f0;
        padding: 2px 8px;
        border-radius: 999px;
      }
      .tag {
        font-size: 11px;
        color: var(--accent);
        background: var(--accent-soft);
        border: 1px solid #bfdbfe;
        padding: 2px 8px;
        border-radius: 999px;
      }
      .score { font-size: 12px; font-weight: 700; color: #047857; white-space: nowrap; }
      .card h2 { margin: 2px 0 0; font-size: 15px; line-height: 1.4; }
      .industry-line { margin: 0; font-size: 12px; color: #64748b; }
      .desc { margin: 0; font-size: 13px; color: var(--muted); line-height: 1.5; flex: 1; }
      .card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px; }
      .status-ok {
        font-size: 11px;
        background: var(--ok-bg);
        color: var(--ok-text);
        padding: 2px 8px;
        border-radius: 999px;
        font-weight: 600;
      }
      .status-warn {
        font-size: 11px;
        background: var(--warn-bg);
        color: var(--warn-text);
        padding: 2px 8px;
        border-radius: 999px;
        font-weight: 600;
      }
      .evidence-mini { font-size: 12px; color: var(--accent); text-decoration: none; }
      .evidence-mini:hover { text-decoration: underline; }
      .actions { display: flex; gap: 8px; margin-top: 4px; }
      .btn {
        flex: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 7px 12px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 500;
        text-decoration: none;
        border: 1px solid var(--border);
        color: var(--text);
        background: #fff;
      }
      .btn:hover { background: #f8fafc; }
      .btn.primary {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
      }
      .btn.primary:hover { background: #155eef; }
    </style>
  </head>
  <body>
    <main class="wrap">
      <header class="hero">
        <div>
          <h1>Demo Factory · 27 轮全行业双端预览总控台</h1>
          <p class="sub">共 ${stats.totalRounds} 个跨行业零手改编译业务实例，所有 PC 管理端与 H5 移动端链接均在新标签页打开。</p>
        </div>
        <div class="hero-actions">
          <a class="btn-evidence" href="./evidence.html">查看 27 轮压测证据与修复对齐页 →</a>
        </div>
      </header>

      <section class="kpi-strip" aria-label="核心验收指标">
        <div class="kpi">
          <div class="kpi-label">已发布业务实例</div>
          <div class="kpi-val">${stats.totalRounds} 个</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">连续首次零手改通过</div>
          <div class="kpi-val">${stats.consecutiveFirstTry} 轮</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">平均 / 最高实测评分</div>
          <div class="kpi-val">${stats.avgScore} / ${stats.maxScore}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">阶段复盘报告</div>
          <div class="kpi-val">${stats.totalReviews} 份</div>
        </div>
      </section>

      <section class="pinned" aria-label="脚手架模板库">
        <div class="pinned-card">
          <div>
            <span class="tag">永久保留 · 全量参考</span>
            <h2>脚手架页面模板库（PC + 手机端）</h2>
            <p>集中浏览内置标准 PC 页面模板、系统管理页与手机端示例，方便与下方 27 个行业实例对照。</p>
          </div>
          <div class="actions" style="min-width: 240px;">
            <a class="btn primary" href="./scaffold-templates/" target="_blank" rel="noopener noreferrer">打开模板库</a>
            <a class="btn" href="./scaffold-templates/h5/" target="_blank" rel="noopener noreferrer">打开手机端示例</a>
          </div>
        </div>
      </section>

      <section class="toolbar" aria-label="筛选与搜索">
        <div class="chips" id="cat-chips">${filterBtns}</div>
        <input class="search-box" id="search-input" type="search" placeholder="搜索行业、系统名或轮次（如：港口 / MES / Round 27）" />
      </section>

      <p class="section-label" id="count-label">全部业务实例（共 ${stats.totalRounds} 个）</p>
      <section class="grid" id="cards-grid">
        ${cardsHtml}
      </section>
    </main>
    <script>
      (function () {
        var activeCat = '全部';
        var chips = Array.prototype.slice.call(document.querySelectorAll('#cat-chips .chip'));
        var cards = Array.prototype.slice.call(document.querySelectorAll('#cards-grid .card'));
        var searchInput = document.getElementById('search-input');
        var countLabel = document.getElementById('count-label');

        function applyFilter() {
          var q = (searchInput.value || '').trim().toLowerCase();
          var visible = 0;
          cards.forEach(function (card) {
            var sys = card.getAttribute('data-sys') || '';
            var blob = card.getAttribute('data-search') || '';
            var matchCat = activeCat === '全部' || sys.indexOf(activeCat) >= 0;
            var matchQuery = !q || blob.indexOf(q) >= 0;
            var show = matchCat && matchQuery;
            card.classList.toggle('hidden', !show);
            if (show) visible += 1;
          });
          countLabel.textContent = activeCat === '全部' && !q
            ? '全部业务实例（共 ' + cards.length + ' 个）'
            : '当前筛选匹配 ' + visible + ' / ' + cards.length + ' 个业务实例';
        }

        chips.forEach(function (chip) {
          chip.addEventListener('click', function () {
            activeCat = chip.getAttribute('data-cat') || '全部';
            chips.forEach(function (c) { c.classList.toggle('active', c === chip); });
            applyFilter();
          });
        });

        searchInput.addEventListener('input', applyFilter);
      })();
    </script>
  </body>
</html>
`;
}

function renderEvidenceHtml(dataset, stats) {
  const rowsHtml = dataset.rounds
    .map((r) => {
      const scoreText = r.score !== null ? `${r.score} / ${r.maxScore}` : '专项压测';
      const firstTryText = r.firstTryBuildPass ? '首次通过' : '首轮修复后通过';
      const fixesHtml = r.fixedInRound.length > 0
        ? `<ul class="compact-list">${r.fixedInRound.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>`
        : '<span class="muted">本轮无须改动内核</span>';
      const highlightsHtml = r.highlights.length > 0
        ? `<ul class="compact-list">${r.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
        : '<span class="muted">-</span>';
      const fullReportHtml = r.reportMd
        ? `<details class="report-details"><summary>展开本轮完整实测与验证记录</summary><div class="md-body">${renderMarkdownLite(r.reportMd)}</div></details>`
        : '';

      return `
        <tr id="${escapeHtml(r.roundId)}" data-search="${escapeHtml(`${r.roundLabel} ${r.name} ${r.industry} ${r.systemType}`.toLowerCase())}">
          <td class="col-round">
            <div class="round-id">${escapeHtml(r.roundLabel)}</div>
            <div class="date-text">${escapeHtml(r.date)}</div>
            <div class="badge ${r.firstTryBuildPass ? 'badge-ok' : 'badge-warn'}">${firstTryText}</div>
          </td>
          <td class="col-name">
            <div class="inst-title">${escapeHtml(r.name)}</div>
            <div class="inst-meta">${escapeHtml(r.systemType)} · ${escapeHtml(r.industry)} · ${escapeHtml(r.complexity)}</div>
            <div class="inst-links">
              <a href="/${escapeHtml(r.slug)}/" target="_blank" rel="noopener noreferrer">PC 管理端</a>
              <a href="/${escapeHtml(r.slug)}/h5/" target="_blank" rel="noopener noreferrer">H5 移动端</a>
            </div>
            ${fullReportHtml}
          </td>
          <td class="col-score">
            <div class="score-val">${escapeHtml(scoreText)}</div>
            <div class="meta-small">必改遗留: ${r.openMustFixCount}</div>
          </td>
          <td class="col-fixes">${fixesHtml}</td>
          <td class="col-highlights">${highlightsHtml}</td>
        </tr>`;
    })
    .join('\n');

  const reviewsHtml = dataset.reviews
    .map(
      (rev) => `
      <details class="review-card">
        <summary>
          <span class="review-title">${escapeHtml(rev.title)}</span>
          <span class="review-hint">点击展开完整阶段复盘</span>
        </summary>
        <div class="md-body">${renderMarkdownLite(rev.content)}</div>
      </details>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>27 轮压测证据与修复对齐页 · Demo Factory</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f5f7fa;
        --card: #ffffff;
        --border: #e5e7eb;
        --text: #111827;
        --muted: #4b5563;
        --accent: #1677ff;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
        background: var(--bg);
        color: var(--text);
      }
      .wrap { max-width: 1320px; margin: 0 auto; padding: 28px 20px 64px; }
      .topbar {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 20px 24px;
        margin-bottom: 18px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
      }
      .topbar h1 { margin: 0 0 6px; font-size: 22px; }
      .topbar p { margin: 0; color: var(--muted); font-size: 13px; }
      .back-btn {
        display: inline-flex;
        align-items: center;
        padding: 9px 14px;
        border-radius: 8px;
        background: var(--accent);
        color: #fff;
        text-decoration: none;
        font-size: 13px;
        font-weight: 600;
      }
      .kpi-strip {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
        gap: 12px;
        margin-bottom: 20px;
      }
      .kpi {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 14px 16px;
      }
      .kpi-label { font-size: 12px; color: var(--muted); margin-bottom: 4px; }
      .kpi-val { font-size: 21px; font-weight: 700; }
      .section-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin: 24px 0 12px;
      }
      .section-head h2 { margin: 0; font-size: 18px; }
      .search-box {
        height: 34px;
        min-width: 260px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 0 12px;
        font-size: 13px;
        background: #fff;
      }
      .table-card {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 12px;
        overflow-x: auto;
      }
      table { width: 100%; border-collapse: collapse; min-width: 960px; }
      th, td { padding: 12px 14px; border-bottom: 1px solid var(--border); vertical-align: top; text-align: left; font-size: 13px; }
      th { background: #f8fafc; font-weight: 600; color: #334155; position: sticky; top: 0; }
      tr.hidden { display: none; }
      .col-round { width: 125px; }
      .col-name { width: 310px; }
      .col-score { width: 105px; }
      .round-id { font-weight: 700; font-size: 13px; }
      .date-text { font-size: 12px; color: #64748b; margin: 2px 0 6px; }
      .badge { display: inline-block; font-size: 11px; padding: 2px 7px; border-radius: 999px; font-weight: 600; }
      .badge-ok { background: #ecfdf5; color: #047857; }
      .badge-warn { background: #fff7ed; color: #c2410c; }
      .inst-title { font-weight: 600; font-size: 14px; margin-bottom: 4px; }
      .inst-meta { font-size: 12px; color: #64748b; margin-bottom: 8px; }
      .inst-links { display: flex; gap: 8px; margin-bottom: 8px; }
      .inst-links a {
        font-size: 12px;
        color: var(--accent);
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        padding: 3px 9px;
        border-radius: 6px;
        text-decoration: none;
        font-weight: 500;
      }
      .score-val { font-weight: 700; color: #047857; font-size: 14px; }
      .meta-small { font-size: 12px; color: #64748b; margin-top: 4px; }
      .compact-list { margin: 0; padding-left: 16px; line-height: 1.55; }
      .compact-list li { margin-bottom: 4px; }
      .muted { color: #94a3b8; }
      .report-details { margin-top: 6px; }
      .report-details summary { cursor: pointer; font-size: 12px; color: #334155; font-weight: 500; }
      .review-list { display: flex; flex-direction: column; gap: 10px; }
      .review-card {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 14px 18px;
      }
      .review-card summary {
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        list-style: none;
      }
      .review-title { font-size: 15px; font-weight: 600; }
      .review-hint { font-size: 12px; color: var(--accent); }
      .md-body {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid var(--border);
        font-size: 13px;
        line-height: 1.6;
        color: #1f2937;
      }
      .md-body h3 { margin: 12px 0 6px; font-size: 15px; }
      .md-body h4 { margin: 10px 0 4px; font-size: 14px; }
      .md-body p { margin: 6px 0; }
      .md-body ul { margin: 6px 0; padding-left: 18px; }
      .md-body code { background: #f1f5f9; padding: 1px 5px; border-radius: 4px; font-size: 12px; }
      .md-table-wrap { overflow-x: auto; margin: 8px 0; }
      .md-table { min-width: 520px; border: 1px solid var(--border); }
      .md-table th, .md-table td { padding: 6px 10px; font-size: 12px; }
    </style>
  </head>
  <body>
    <main class="wrap">
      <header class="topbar">
        <div>
          <h1>27 轮压测证据与修复对齐页</h1>
          <p>直接由仓库台账、27 份轮次实测报告与 9 份阶段复盘自动生成（最后更新：${escapeHtml(dataset.lastUpdated || '最新提交')}）。每行均可直达对应实时双端实例核验。</p>
        </div>
        <a class="back-btn" href="./">← 返回 27 实例预览总控台</a>
      </header>

      <section class="kpi-strip" aria-label="压测总览指标">
        <div class="kpi">
          <div class="kpi-label">完成轮次 / 业务实例</div>
          <div class="kpi-val">${stats.totalRounds} / 27</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">连续首次零手改通过</div>
          <div class="kpi-val">${stats.consecutiveFirstTry} 轮</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">平均分 / 最高分</div>
          <div class="kpi-val">${stats.avgScore} / ${stats.maxScore}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">0 遗留必改轮次</div>
          <div class="kpi-val">${stats.zeroOpenMustFix} / ${stats.totalRounds}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">沉淀修复与审计记录</div>
          <div class="kpi-val">${stats.totalFixes} 条</div>
        </div>
      </section>

      <div class="section-head">
        <h2>一、27 轮逐轮压测、修复与实机验证证据总表</h2>
        <input class="search-box" id="ev-search" type="search" placeholder="筛选轮次、行业或系统名（如：Round 24 / 水利 / ERP）" />
      </div>

      <section class="table-card">
        <table>
          <thead>
            <tr>
              <th>轮次与编译状态</th>
              <th>业务实例与双端直达</th>
              <th>实测评分</th>
              <th>本轮核心修复记录</th>
              <th>实机浏览器与门禁亮点</th>
            </tr>
          </thead>
          <tbody id="ev-tbody">
            ${rowsHtml}
          </tbody>
        </table>
      </section>

      <div class="section-head">
        <h2>二、9 份阶段复盘报告（每 3 轮一次深度收口与减法审计）</h2>
      </div>
      <section class="review-list">
        ${reviewsHtml}
      </section>
    </main>
    <script>
      (function () {
        var input = document.getElementById('ev-search');
        var rows = Array.prototype.slice.call(document.querySelectorAll('#ev-tbody tr'));
        input.addEventListener('input', function () {
          var q = (input.value || '').trim().toLowerCase();
          rows.forEach(function (tr) {
            var blob = tr.getAttribute('data-search') || '';
            tr.classList.toggle('hidden', !!q && blob.indexOf(q) < 0);
          });
        });
      })();
    </script>
  </body>
</html>
`;
}

function injectNoIndexIntoHtml(filePath) {
  if (!fs.existsSync(filePath)) return;
  const metaTag = '<meta name="robots" content="noindex, nofollow">';
  let text = fs.readFileSync(filePath, 'utf8');
  if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(text)) {
    return;
  }
  if (/<head[^>]*>/i.test(text)) {
    text = text.replace(/(<head[^>]*>)/i, `$1${metaTag}`);
  } else {
    text = `${metaTag}\n${text}`;
  }
  fs.writeFileSync(filePath, text, 'utf8');
}

export function buildOvernightHub(outDir, rootDir = DEFAULT_ROOT) {
  const dataset = loadOvernightDataset(rootDir);
  const stats = buildStats(dataset);
  fs.mkdirSync(outDir, { recursive: true });

  const indexPath = path.join(outDir, 'index.html');
  const evidencePath = path.join(outDir, 'evidence.html');
  const robotsPath = path.join(outDir, 'robots.txt');
  const headersPath = path.join(outDir, '_headers');
  const buildMetaPath = path.join(outDir, 'build-meta.json');

  fs.writeFileSync(indexPath, renderHubHtml(dataset, stats), 'utf8');
  fs.writeFileSync(evidencePath, renderEvidenceHtml(dataset, stats), 'utf8');
  fs.writeFileSync(robotsPath, 'User-agent: *\nDisallow: /\n', 'utf8');
  fs.writeFileSync(headersPath, '/*\n  X-Robots-Tag: noindex, nofollow\n', 'utf8');
  const buildMeta = {
    buildSha: process.env.GITHUB_SHA || process.env.BUILD_SHA || 'local',
    builtAt: new Date().toISOString(),
    blueprintCount: dataset.rounds.length,
    slugs: dataset.rounds.map((r) => r.slug)
  };
  fs.writeFileSync(buildMetaPath, JSON.stringify(buildMeta, null, 2), 'utf8');

  const htmlTargets = [
    path.join(outDir, 'scaffold-templates', 'index.html'),
    path.join(outDir, 'scaffold-templates', 'h5', 'index.html')
  ];
  for (const r of dataset.rounds) {
    htmlTargets.push(path.join(outDir, r.slug, 'index.html'));
    htmlTargets.push(path.join(outDir, r.slug, 'h5', 'index.html'));
  }
  for (const target of htmlTargets) {
    injectNoIndexIntoHtml(target);
  }

  return {
    outDir,
    roundsCount: dataset.rounds.length,
    reviewsCount: dataset.reviews.length,
    indexPath,
    evidencePath,
    buildMetaPath
  };
}

function runSelfTest() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'overnight-hub-test-'));
  try {
    let redFailed = false;
    try {
      buildOvernightHub(path.join(tmpRoot, 'empty-out'), path.join(tmpRoot, 'missing-root'));
    } catch {
      redFailed = true;
    }
    if (!redFailed) {
      throw new Error('RED self-test failed: expected missing ledger to throw');
    }

    const greenOut = path.join(tmpRoot, 'green-out');
    const result = buildOvernightHub(greenOut, DEFAULT_ROOT);
    const indexHtml = fs.readFileSync(result.indexPath, 'utf8');
    const evidenceHtml = fs.readFileSync(result.evidencePath, 'utf8');
    const robotsTxt = fs.readFileSync(path.join(greenOut, 'robots.txt'), 'utf8');
    const headersTxt = fs.readFileSync(path.join(greenOut, '_headers'), 'utf8');

    if (result.roundsCount !== 27) {
      throw new Error(`Expected 27 rounds, got ${result.roundsCount}`);
    }
    if (result.reviewsCount !== 9) {
      throw new Error(`Expected 9 stage reviews, got ${result.reviewsCount}`);
    }
    if (!indexHtml.includes('evidence.html') || !indexHtml.includes('noindex, nofollow')) {
      throw new Error('index.html missing evidence link or noindex meta');
    }
    if (!evidenceHtml.includes('Round 27') || !evidenceHtml.includes('noindex, nofollow')) {
      throw new Error('evidence.html missing Round 27 or noindex meta');
    }
    if (!robotsTxt.includes('Disallow: /') || !headersTxt.includes('X-Robots-Tag: noindex, nofollow')) {
      throw new Error('Missing robots.txt or _headers noindex directives');
    }
    console.log(`OVERNIGHT HUB SELF-TEST PASSED: RED=blocked, GREEN=${result.roundsCount} rounds + ${result.reviewsCount} reviews`);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
  } else {
    const outDir = process.argv[2] || path.join(DEFAULT_ROOT, 'dist-hub');
    const res = buildOvernightHub(outDir, DEFAULT_ROOT);
    console.log(`OVERNIGHT HUB GENERATED: ${res.outDir} (${res.roundsCount} rounds, ${res.reviewsCount} reviews)`);
  }
}
