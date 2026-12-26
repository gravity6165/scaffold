import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
};

async function mountVirtualOrigin(page, originPrefix, rootDir) {
  await page.route(`${originPrefix}/**`, async (route) => {
    const reqUrl = new URL(route.request().url());
    const rel = decodeURIComponent(reqUrl.pathname === '/' ? 'index.html' : reqUrl.pathname.replace(/^\/+/, ''));
    let filePath = path.join(rootDir, rel);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath)) {
      filePath = path.join(rootDir, 'index.html');
    }
    if (!fs.existsSync(filePath)) {
      await route.fulfill({ status: 404, body: 'Not Found' });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    await route.fulfill({
      status: 200,
      contentType: MIME[ext] || 'application/octet-stream',
      body: fs.readFileSync(filePath)
    });
  });
}

function parseArgs(argv) {
  const args = argv.slice(2);
  let target = 'workspace';
  let baseline = false;
  let candidatesOnly = false;
  let compiled = false;
  for (const arg of args) {
    if (arg === '--baseline') {
      baseline = true;
    } else if (arg === '--candidates-only') {
      candidatesOnly = true;
    } else if (arg === '--compiled') {
      compiled = true;
    } else if (!arg.startsWith('--')) {
      target = arg;
    }
  }
  return { target, baseline, candidatesOnly, compiled };
}

async function main() {
  const root = process.cwd();
  const { target, baseline, candidatesOnly, compiled } = parseArgs(process.argv);
  const outDir = path.join(root, 'artifacts', 'visual-compiler', target);
  fs.mkdirSync(outDir, { recursive: true });

  const h5Dist = path.join(root, 'apps', 'h5-mobile', 'dist');
  const shouldRenderBaseline = !compiled && (baseline || !candidatesOnly);

  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const saved = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2
    });
    const page = await context.newPage();

    if (compiled) {
      if (!fs.existsSync(h5Dist)) {
        throw new Error(`Missing H5 dist directory: ${h5Dist}`);
      }
      await mountVirtualOrigin(page, 'http://h5.local', h5Dist);
      await page.goto('http://h5.local/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(450);
      const lightPath = path.join(outDir, 'compiled-v21-light.png');
      await page.screenshot({ path: lightPath, fullPage: false });
      saved.push(lightPath);

      const themeToggle = page.locator('[data-testid="h5-theme-toggle"]');
      if ((await themeToggle.count()) > 0) {
        await themeToggle.click();
      } else {
        await page.evaluate(() => {
          document.documentElement.dataset.theme = 'dark';
        });
      }
      await page.waitForTimeout(350);
      const darkPath = path.join(outDir, 'compiled-v21-dark.png');
      await page.screenshot({ path: darkPath, fullPage: false });
      saved.push(darkPath);
    } else {
      if (shouldRenderBaseline) {
        if (!fs.existsSync(h5Dist)) {
          throw new Error(`Missing H5 dist directory: ${h5Dist}`);
        }
        await mountVirtualOrigin(page, 'http://h5.local', h5Dist);
        await page.goto('http://h5.local/', { waitUntil: 'networkidle' });
        await page.waitForTimeout(450);
        const baselinePath = path.join(outDir, 'baseline-v20-light.png');
        await page.screenshot({ path: baselinePath, fullPage: false });
        saved.push(baselinePath);
      }

      if (!baseline || !candidatesOnly) {
        await mountVirtualOrigin(page, 'http://candidate.local', outDir);
        const candidateFiles = fs
          .readdirSync(outDir)
          .filter((f) => /^candidate-.*\.html$/i.test(f))
          .sort();
        for (const file of candidateFiles) {
          const baseName = file.replace(/\.html$/i, '');
          const pngPath = path.join(outDir, `${baseName}-light.png`);
          await page.goto(`http://candidate.local/${encodeURIComponent(file)}`, { waitUntil: 'load' });
          await page.waitForTimeout(250);
          await page.screenshot({ path: pngPath, fullPage: false });
          saved.push(pngPath);
        }
      }
    }

    await context.close();
  } finally {
    await browser.close();
  }

  console.log(JSON.stringify({ target, compiled, rendered: saved }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
