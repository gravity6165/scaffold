import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const USER_AGENT =
  'Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)';

const TARGETS = [
  {
    library: 'ant-design-mobile',
    url: 'https://mobile.ant.design/components/toast',
    repo: 'https://github.com/ant-design/ant-design-mobile',
    commit: '6b73acf',
  },
  {
    library: 'vant',
    url: 'https://vant-ui.github.io/vant/#/en-US/toast',
    repo: 'https://github.com/youzan/vant',
    commit: '6deb2e9',
  },
  {
    library: 'tdesign-mobile-vue',
    url: 'https://tdesign.tencent.com/mobile-vue/components/toast',
    repo: 'https://github.com/Tencent/tdesign-mobile-vue',
    commit: 'bac6d8f',
  },
];

async function probeTarget(browser, target) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    userAgent: USER_AGENT,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const startedAt = Date.now();
  try {
    const response = await page.goto(target.url, {
      waitUntil: 'domcontentloaded',
      timeout: 20000,
    });
    await page.waitForTimeout(1500);
    const meta = await page.evaluate(() => {
      const rootStyle = window.getComputedStyle(document.documentElement);
      const bodyStyle = window.getComputedStyle(document.body);
      const keyframes = [];
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          for (const rule of Array.from(sheet.cssRules || [])) {
            if (rule.type === CSSRule.KEYFRAMES_RULE) {
              keyframes.push(rule.name);
            }
          }
        } catch {}
      }
      return {
        title: document.title,
        finalUrl: window.location.href,
        hasHorizontalOverflow:
          document.documentElement.scrollWidth > window.innerWidth + 1,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        fontFamily: bodyStyle.fontFamily,
        fontSize: bodyStyle.fontSize,
        bodyBg: bodyStyle.backgroundColor,
        rootCssVarCount: Array.from(rootStyle).filter((k) =>
          k.startsWith('--')
        ).length,
        keyframesSample: keyframes.slice(0, 15),
        iframeCount: document.querySelectorAll('iframe').length,
      };
    });
    return {
      ...target,
      ok: true,
      httpStatus: response ? response.status() : null,
      elapsedMs: Date.now() - startedAt,
      dom: meta,
    };
  } catch (error) {
    return {
      ...target,
      ok: false,
      elapsedMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    await context.close();
  }
}

async function main() {
  const outArg = process.argv.indexOf('--out');
  const outPath =
    outArg >= 0 && process.argv[outArg + 1]
      ? path.resolve(process.argv[outArg + 1])
      : null;

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const results = [];
    for (const target of TARGETS) {
      results.push(await probeTarget(browser, target));
    }
    const payload = {
      probedAt: new Date().toISOString(),
      viewport: '390x844@2x',
      userAgent: USER_AGENT,
      results,
    };
    const json = JSON.stringify(payload, null, 2);
    if (outPath) {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, `${json}\n`, 'utf8');
    } else {
      console.log(json);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
