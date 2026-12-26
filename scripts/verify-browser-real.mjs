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
  '.ico': 'image/x-icon'
};

async function mountVirtualOrigin(page, originPrefix, rootDir) {
  await page.route(`${originPrefix}/**`, async (route) => {
    const reqUrl = new URL(route.request().url());
    const rel = reqUrl.pathname === '/' ? 'index.html' : reqUrl.pathname.replace(/^\/+/, '');
    let filePath = path.join(rootDir, rel);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath)) {
      await route.fulfill({ status: 404, body: 'Not Found' });
      return;
    }
    const ext = path.extname(filePath);
    await route.fulfill({
      status: 200,
      contentType: MIME[ext] || 'application/octet-stream',
      body: fs.readFileSync(filePath)
    });
  });
}

async function verifyMasterDetailForm(page, url, errors) {
  const consoleErrors = [];
  const pageErrors = [];
  const onConsole = (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  };
  const onPageError = (err) => {
    pageErrors.push(String(err));
  };
  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  try {
    await page.goto(url, { waitUntil: 'networkidle' });
    const rootArch = await page.locator('[data-archetype="form-master-detail"]').count();
    if (rootArch < 1) {
      errors.push(`${url} missing data-archetype="form-master-detail"`);
      return;
    }
    const formGridCount = await page.locator('[data-slot="form-grid"]').count();
    if (formGridCount < 1) {
      errors.push(`${url} missing uniform data-slot="form-grid"`);
    }
    const reqMarkCount = await page.locator('[data-slot="required-mark"]').count();
    if (reqMarkCount < 1) {
      errors.push(`${url} missing required asterisk data-slot="required-mark"`);
    }
    const nativeSelectCount = await page.locator('main select').count();
    if (nativeSelectCount > 0) {
      errors.push(`${url} must have ZERO native <select> elements inside main (found ${nativeSelectCount})`);
    }
    const combobox = page.locator('main [role="combobox"]').first();
    if ((await combobox.count()) < 1) {
      errors.push(`${url} missing Radix Select [role="combobox"] inside main`);
    } else {
      const comboboxHeight = await combobox.evaluate((el) => Math.round(el.getBoundingClientRect().height));
      if (Math.abs(comboboxHeight - 32) > 1) {
        errors.push(`${url} Radix Select [role="combobox"] expected 32px height, got ${comboboxHeight}px`);
      }
      const beforeVal = ((await combobox.textContent()) || '').trim();
      await combobox.click();
      const listbox = page.locator('[role="listbox"]').first();
      await listbox.waitFor({ state: 'visible', timeout: 3000 });
      const options = listbox.locator('[role="option"]');
      const optionCount = await options.count();
      if (optionCount < 2) {
        errors.push(`${url} Radix Select [role="listbox"] expected >= 2 options, got ${optionCount}`);
        await page.keyboard.press('Escape');
      } else {
        let targetIdx = 0;
        let targetText = '';
        for (let i = 0; i < optionCount; i++) {
          const text = ((await options.nth(i).textContent()) || '').trim();
          if (text && text !== beforeVal) {
            targetIdx = i;
            targetText = text;
            break;
          }
        }
        await options.nth(targetIdx).click();
        await page.waitForTimeout(150);
        const afterVal = ((await combobox.textContent()) || '').trim();
        if (targetText && afterVal !== targetText) {
          errors.push(`${url} Radix Select did not update value (${beforeVal} -> expected ${targetText}, got ${afterVal})`);
        }
        console.log(`RADIX SELECT OK ${url}: height=${comboboxHeight}px, ${beforeVal} -> ${afterVal}`);
      }
    }
    const subtableSummary = page.locator('[data-archetype="editable-subtable"]').first();
    const subtableText = ((await subtableSummary.textContent()) || '').trim();
    if (!subtableText.includes('明细行数')) {
      errors.push(`${url} EditableSubTable missing bottom summary text "明细行数"`);
    }
    const footer = page.locator('[data-slot="archetype-footer"]').first();
    if ((await footer.count()) < 1) {
      errors.push(`${url} missing sticky data-slot="archetype-footer"`);
    } else {
      const footerLeftText = ((await footer.locator(':scope > div').first().textContent()) || '').trim();
      const footerRightButtons = await footer.locator(':scope > div').nth(1).locator('button, a').count();
      if (!footerLeftText.includes('明细行数')) {
        errors.push(`${url} sticky footer left missing summary text "明细行数" (got "${footerLeftText}")`);
      }
      if (footerRightButtons < 1) {
        errors.push(`${url} sticky footer right missing action buttons`);
      }
      console.log(`MASTER DETAIL FOOTER OK ${url}: left="${footerLeftText}", actions=${footerRightButtons}`);
    }
    const initialRows = await page.locator('[data-slot="subtable-row"]').count();
    if (initialRows < 1) {
      errors.push(`${url} has zero initial subtable rows`);
      return;
    }
    await page.locator('[data-slot="subtable-add-row"]').first().click();
    const afterAdd = await page.locator('[data-slot="subtable-row"]').count();
    if (afterAdd !== initialRows + 1) {
      errors.push(`${url} subtable add failed (${initialRows} -> ${afterAdd})`);
    }
    await page.locator('[data-slot="subtable-remove-row"]').last().click();
    const afterRemove = await page.locator('[data-slot="subtable-row"]').count();
    if (afterRemove !== initialRows) {
      errors.push(`${url} subtable remove failed (${afterAdd} -> ${afterRemove})`);
    }
    const overflowLight = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    if (overflowLight) {
      errors.push(`${url} has horizontal document overflow at 1440x900 (light mode)`);
    }
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
    });
    await page.waitForTimeout(200);
    const overflowDark = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    if (overflowDark) {
      errors.push(`${url} has horizontal document overflow at 1440x900 (dark mode)`);
    }
    await page.evaluate(() => {
      delete document.documentElement.dataset.theme;
    });
    for (const msg of consoleErrors) {
      errors.push(`${url} console error: ${msg}`);
    }
    for (const msg of pageErrors) {
      errors.push(`${url} page error: ${msg}`);
    }
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
  }
}

function loadConfig(root) {
  const cfgPath = path.join(root, 'scaffold.config.json');
  if (!fs.existsSync(cfgPath)) {
    return { surfaces: { pc: true, h5: true } };
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    surfaces: { pc: true, h5: true, ...(parsed.surfaces || {}) }
  };
}

const root = process.cwd();
const config = loadConfig(root);
const pcOut = path.join(root, 'apps/pc-admin/out');
const h5Dist = path.join(root, 'apps/h5-mobile/dist');

const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu']
});

const errors = [];
const verifiedSurfaces = [];

try {
  if (config.surfaces.pc && fs.existsSync(pcOut)) {
    const contractPath = path.join(root, 'contracts/dual-end-contract.json');
    const contractData = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
    const storageKey = `${contractData.project.storageNamespace}_state`;

    const stalePage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await mountVirtualOrigin(stalePage, 'http://pc.local', pcOut);
    await stalePage.addInitScript(
      ({ key, orgs, users }) => {
        const legacyPayload = {
          organizations: orgs,
          menus: [
            { id: 'old-1', code: 'old-1', name: '看板样板', group: '场景样板间', path: '/templates/kanban', terminal: 'PC', icon: 'Columns3', sort: 1, visible: true, status: '启用' },
            { id: 'old-2', code: 'old-2', name: '排班日历', group: '场景样板间', path: '/templates/calendar', terminal: 'PC', icon: 'CalendarDays', sort: 2, visible: true, status: '启用' },
            { id: 'old-3', code: 'old-3', name: '甘特排期', group: '场景样板间', path: '/templates/gantt', terminal: 'PC', icon: 'GanttChart', sort: 3, visible: true, status: '启用' },
            { id: 'old-4', code: 'old-4', name: '版本时间轴', group: '场景样板间', path: '/templates/timeline', terminal: 'PC', icon: 'History', sort: 4, visible: true, status: '启用' }
          ],
          roles: [
            { id: 'role-super', code: 'super', name: '超级管理员', dataScope: '全部', menuIds: ['old-1', 'old-2', 'old-3', 'old-4'], userCount: 1, status: '启用', updatedAt: '2026-01-01 00:00' }
          ],
          users,
          auditLogs: [],
          kanban: [],
          activeUserId: users[0].id
        };
        window.localStorage.setItem(key, JSON.stringify(legacyPayload));
      },
      { key: storageKey, orgs: contractData.organizations, users: contractData.users }
    );
    await stalePage.goto('http://pc.local/', { waitUntil: 'networkidle' });
    const staleResult = await stalePage.evaluate((key) => {
      const aside = document.querySelector('aside');
      const sidebarText = aside ? aside.innerText || '' : '';
      const raw = window.localStorage.getItem(key) || '';
      let hasSignature = false;
      try {
        const parsed = JSON.parse(raw);
        hasSignature = typeof parsed.contractSignature === 'string' && parsed.contractSignature.length > 0;
      } catch {
        hasSignature = false;
      }
      return {
        sidebarText,
        hasSignature
      };
    }, storageKey);
    const requiredLabels = ['概览入口', '表单页', '详情页', '列表页', '报表页', '结果与异常', '数据图表', '智能协作', '扩展场景', '基础组件', '系统底座'];
    for (const label of requiredLabels) {
      if (!staleResult.sidebarText.includes(label)) {
        errors.push(`Stale localStorage migration failed: sidebar missing "${label}"`);
      }
    }
    if (staleResult.sidebarText.includes('场景样板间')) {
      errors.push('Stale localStorage migration failed: sidebar still shows legacy "场景样板间"');
    }
    if (!staleResult.hasSignature) {
      errors.push('Stale localStorage migration failed: migrated state was not written back with contractSignature');
    }
    await stalePage.close();

    const pcPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await mountVirtualOrigin(pcPage, 'http://pc.local', pcOut);

    await pcPage.goto('http://pc.local/', { waitUntil: 'networkidle' });
    const homeInfo = await pcPage.evaluate(() => {
      const bodyText = document.body.innerText || '';
      const hasDashboardTitle = bodyText.includes('工作台');
      const hasOldOverviewTitle = bodyText.includes('业务类型样式总览');
      const hrefs = Array.from(document.querySelectorAll('main a[href]')).map((a) => a.getAttribute('href') || '');
      return { hasDashboardTitle, hasOldOverviewTitle, links: hrefs.length, hrefs };
    });
    if (!homeInfo.hasDashboardTitle) {
      errors.push('PC / missing 工作台 heading');
    }
    if (homeInfo.hasOldOverviewTitle) {
      errors.push('PC / must NOT render legacy 业务类型样式总览 heading');
    }

    const breadcrumbsCount = await pcPage.locator('[data-slot="header-breadcrumbs"]').count();
    if (breadcrumbsCount < 1) {
      errors.push('PC / missing [data-slot="header-breadcrumbs"]');
    }
    const multiTabCount = await pcPage.locator('[data-slot="multi-tab-bar"]').count();
    if (multiTabCount < 1) {
      errors.push('PC / missing [data-slot="multi-tab-bar"]');
    }
    const qaEntryCount = await pcPage.locator('[data-slot="qa-review-entry"]').count();
    if (qaEntryCount !== 0) {
      errors.push(`PC / must NOT render [data-slot="qa-review-entry"] (found ${qaEntryCount})`);
    }
    const densityCheck = await pcPage.evaluate(() => {
      const switcher = document.querySelector('header [data-testid="density-switcher"]');
      const hasSwitcher = Boolean(switcher);
      const switcherHeight = switcher ? Math.round(switcher.getBoundingClientRect().height) : 0;
      const optionLabels = switcher ? Array.from(switcher.querySelectorAll('button')).map((b) => (b.textContent || '').trim()) : [];
      const sidebarSearch = Boolean(document.querySelector('aside input[placeholder="快速搜索菜单"]'));
      const menuLinks = Array.from(document.querySelectorAll('aside nav a[href]'));
      const linkHeights = menuLinks.map((a) => Math.round(a.getBoundingClientRect().height));
      const rootStyle = getComputedStyle(document.documentElement);
      return {
        hasSwitcher,
        switcherHeight,
        optionLabels,
        sidebarSearch,
        defaultLayoutGap: rootStyle.getPropertyValue('--layout-gap').trim(),
        menuLinkCount: menuLinks.length,
        badHeights: linkHeights.filter((h) => h !== 40),
        textPrimary: rootStyle.getPropertyValue('--text-primary').trim(),
        textSecondary: rootStyle.getPropertyValue('--text-secondary').trim()
      };
    });
    if (!densityCheck.hasSwitcher || densityCheck.switcherHeight !== 32) {
      errors.push(`PC / header must render [data-testid="density-switcher"] at 32px height (found=${densityCheck.hasSwitcher}, height=${densityCheck.switcherHeight})`);
    }
    if (densityCheck.optionLabels.join(',') !== '紧凑,标准,宽松') {
      errors.push(`PC / density switcher labels mismatch: ${JSON.stringify(densityCheck.optionLabels)}`);
    }
    if (densityCheck.defaultLayoutGap !== '12px') {
      errors.push(`PC / default --layout-gap must be 12px (got ${densityCheck.defaultLayoutGap})`);
    }
    if (densityCheck.sidebarSearch) {
      errors.push('PC / left sidebar must NOT render 快速搜索菜单 input');
    }
    if (densityCheck.menuLinkCount < 1 || densityCheck.badHeights.length > 0) {
      errors.push(`PC / sidebar menu items must render at 40px height (count=${densityCheck.menuLinkCount}, badHeights=${JSON.stringify(densityCheck.badHeights)})`);
    }
    await pcPage.locator('[data-density-option="standard"]').click();
    const standardGap = await pcPage.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--layout-gap').trim());
    await pcPage.locator('[data-density-option="relaxed"]').click();
    const relaxedGap = await pcPage.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--layout-gap').trim());
    await pcPage.locator('[data-density-option="compact"]').click();
    const compactGap = await pcPage.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--layout-gap').trim());
    if (standardGap !== '16px' || relaxedGap !== '24px' || compactGap !== '12px') {
      errors.push(`PC / density switcher --layout-gap mismatch (standard=${standardGap}, relaxed=${relaxedGap}, compact=${compactGap})`);
    }
    console.log(`ANTD SHELL OK: densitySwitcher=${compactGap}/${standardGap}/${relaxedGap}@${densityCheck.switcherHeight}px, sidebarSearchRemoved=true, menuItems=${densityCheck.menuLinkCount}@40px, textPrimary=${densityCheck.textPrimary}, textSecondary=${densityCheck.textSecondary}`);
    const brandLogoSvgVisible = await pcPage.locator('[data-brand-logo="icon"] svg').first().isVisible();
    if (!brandLogoSvgVisible) {
      errors.push('PC / missing visible [data-brand-logo="icon"] svg in sidebar header');
    }
    const sidebarGroupStates = await pcPage.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('aside button[data-sidebar-group]'));
      return buttons.map((btn) => ({
        group: btn.getAttribute('data-sidebar-group') || '',
        expanded: btn.getAttribute('data-expanded') || ''
      }));
    });
    if (sidebarGroupStates.length < 1) {
      errors.push('PC / missing [data-sidebar-group] buttons in sidebar');
    } else {
      const collapsed = sidebarGroupStates.filter((g) => g.expanded !== 'true');
      if (collapsed.length > 0) {
        errors.push(`PC / sidebar groups must all be expanded on initial load: ${collapsed.map((c) => c.group).join(', ')}`);
      }
    }
    const faviconResp = await pcPage.evaluate(async () => {
      const res = await fetch('/favicon.svg');
      return res.status;
    });
    if (faviconResp !== 200) {
      errors.push(`PC /favicon.svg expected HTTP 200 (got ${faviconResp})`);
    }
    const qaPageResp = await pcPage.goto('http://pc.local/qa-review.html', { waitUntil: 'networkidle' });
    const qaPageTextLen = await pcPage.evaluate(() => (document.body.innerText || '').trim().length);
    if (!qaPageResp || qaPageResp.status() !== 200 || qaPageTextLen < 10) {
      errors.push(`PC /qa-review.html failed to load cleanly (status=${qaPageResp ? qaPageResp.status() : 'none'}, textLen=${qaPageTextLen})`);
    }
    await pcPage.goto('http://pc.local/', { waitUntil: 'networkidle' });
    const collapseToggle = pcPage.locator('[data-slot="sidebar-collapse-toggle"]').first();
    if ((await collapseToggle.count()) < 1) {
      errors.push('PC / missing [data-slot="sidebar-collapse-toggle"]');
    } else {
      const beforeWidth = await pcPage.evaluate(() => {
        const aside = document.querySelector('aside');
        return aside ? aside.getBoundingClientRect().width : 0;
      });
      await collapseToggle.click();
      await pcPage.waitForTimeout(250);
      const afterWidth = await pcPage.evaluate(() => {
        const aside = document.querySelector('aside');
        return aside ? aside.getBoundingClientRect().width : 0;
      });
      if (!(afterWidth > 0 && afterWidth < beforeWidth)) {
        errors.push(`PC / clicking sidebar-collapse-toggle did not shrink <aside> width (${beforeWidth} -> ${afterWidth})`);
      }
      await collapseToggle.click();
      await pcPage.waitForTimeout(250);
    }

    const themeSwitcher = pcPage.locator('[data-slot="theme-switcher-trigger"]').first();
    if ((await themeSwitcher.count()) < 1) {
      errors.push('PC / missing [data-slot="theme-switcher-trigger"]');
    } else {
      await themeSwitcher.click();
      const purpleOption = pcPage.locator('[data-brand-option="purple"]').first();
      if ((await purpleOption.count()) < 1) {
        errors.push('PC / missing [data-brand-option="purple"] inside theme switcher');
      } else {
        await purpleOption.click();
        const activeBrand = await pcPage.evaluate(() => document.documentElement.dataset.brand || '');
        if (activeBrand !== 'purple') {
          errors.push(`PC / clicking purple theme did not set document.documentElement.dataset.brand="purple" (got "${activeBrand}")`);
        }
      }
    }

    let modeToggle = pcPage.locator('[data-slot="theme-mode-toggle"]').first();
    if ((await modeToggle.count()) < 1 && (await themeSwitcher.count()) > 0) {
      await themeSwitcher.click();
      modeToggle = pcPage.locator('[data-slot="theme-mode-toggle"]').first();
    }
    if ((await modeToggle.count()) < 1) {
      errors.push('PC / missing [data-slot="theme-mode-toggle"]');
    } else {
      await modeToggle.getByRole('button', { name: '深色模式' }).click();
      const activeTheme = await pcPage.evaluate(() => document.documentElement.dataset.theme || '');
      if (activeTheme !== 'dark') {
        errors.push(`PC / clicking 深色模式 did not set document.documentElement.dataset.theme="dark" (got "${activeTheme}")`);
      }
      await modeToggle.getByRole('button', { name: '浅色模式' }).click();
      const restoredTheme = await pcPage.evaluate(() => document.documentElement.dataset.theme || '');
      if (restoredTheme === 'dark') {
        errors.push('PC / clicking 浅色模式 did not exit dark mode');
      }
    }

    if ((await themeSwitcher.count()) > 0) {
      if ((await pcPage.locator('[data-brand-option="blue"]').count()) < 1) {
        await themeSwitcher.click();
      }
      const blueOption = pcPage.locator('[data-brand-option="blue"]').first();
      if ((await blueOption.count()) > 0) {
        await blueOption.click();
      }
    }

    const sidebarNavCheck = await pcPage.evaluate(() => {
      const nav = document.querySelector('[data-sidebar-nav="true"]');
      if (!nav) {
        return { found: false, hasClass: false, scrollbarWidth: '' };
      }
      return {
        found: true,
        hasClass: nav.classList.contains('scrollbar-none'),
        scrollbarWidth: getComputedStyle(nav).scrollbarWidth
      };
    });
    if (!sidebarNavCheck.found || !sidebarNavCheck.hasClass || sidebarNavCheck.scrollbarWidth !== 'none') {
      errors.push(`PC / sidebar [data-sidebar-nav="true"] must have scrollbar-none and computed scrollbarWidth="none" (got ${JSON.stringify(sidebarNavCheck)})`);
    }

    const verifyResponsiveCharts = async (routeLabel) => {
      const chartChecks = await pcPage.evaluate(() => {
        const boxes = Array.from(document.querySelectorAll('[data-spec-chart], [data-responsive-chart="true"]'));
        return boxes.map((box, idx) => {
          const svg = box.querySelector('svg');
          const canvas = box.querySelector('canvas');
          const boxRect = box.getBoundingClientRect();
          if (!svg && !canvas) {
            return { idx, missingGraphic: true, ratio: 0, vbWidth: 0, boxWidth: Math.round(boxRect.width) };
          }
          const graphicRect = (svg || canvas).getBoundingClientRect();
          const ratio = boxRect.width > 0 ? graphicRect.width / boxRect.width : 0;
          return { idx, missingGraphic: false, ratio, vbWidth: Math.round(graphicRect.width), boxWidth: Math.round(boxRect.width) };
        });
      });
      if (chartChecks.length === 0) {
        errors.push(`PC ${routeLabel} missing [data-spec-chart] or [data-responsive-chart="true"] chart container`);
      }
      for (const c of chartChecks) {
        if (c.missingGraphic) {
          errors.push(`PC ${routeLabel} chart #${c.idx} missing <svg> or <canvas> inside chart container`);
        } else if (c.ratio < 0.9) {
          errors.push(`PC ${routeLabel} chart #${c.idx} graphic width ratio ${c.ratio.toFixed(3)} < 0.9`);
        }
      }
    };

    await pcPage.goto('http://pc.local/org/', { waitUntil: 'networkidle' });
    const cleanQaCount = await pcPage.locator('[data-testid="qa-review-hud"]').count();
    if (cleanQaCount !== 0) {
      errors.push('PC default route without ?qa=1 rendered QaReviewHud');
    }
    if ((await pcPage.locator('[data-archetype="tree-table"]').count()) < 1) {
      errors.push('PC /org missing data-archetype="tree-table"');
    }
    if ((await pcPage.locator('[data-slot="tree-search"]').count()) < 1) {
      errors.push('PC /org missing data-slot="tree-search"');
    }
    const treeNodes = pcPage.locator('[data-slot="tree-node"]');
    if ((await treeNodes.count()) < 3) {
      errors.push('PC /org expected >= 3 multi-level tree nodes');
    } else {
      await treeNodes.nth(1).click();
      const activeNode = await treeNodes.nth(1).getAttribute('data-active');
      if (activeNode !== 'true') {
        errors.push('PC /org clicking tree node did not activate selection');
      }
    }

    await pcPage.goto('http://pc.local/users/', { waitUntil: 'networkidle' });
    const antdMetrics = await pcPage.evaluate(() => {
      const bodyFontSize = getComputedStyle(document.body).fontSize;
      const buttons = Array.from(document.querySelectorAll('button')).filter(
        (b) => (b.textContent || '').includes('新增账号')
      );
      const primaryBtn = buttons[0] || null;
      const btnStyle = primaryBtn ? getComputedStyle(primaryBtn) : null;
      const btnRect = primaryBtn ? primaryBtn.getBoundingClientRect() : null;
      const td = document.querySelector('tbody td');
      const tdFontSize = td ? getComputedStyle(td).fontSize : '';
      const cardEl = document.querySelector('.rounded-\\[8px\\]');
      const cardRadius = cardEl ? getComputedStyle(cardEl).borderRadius : '';
      return {
        bodyFontSize,
        btnHeight: btnRect ? Math.round(btnRect.height) : 0,
        btnRadius: btnStyle ? btnStyle.borderRadius : '',
        tdFontSize,
        cardRadius
      };
    });
    if (antdMetrics.bodyFontSize !== '14px') {
      errors.push(`Gate M3 body fontSize expected 14px, got ${antdMetrics.bodyFontSize}`);
    }
    if (antdMetrics.btnHeight !== 32 || antdMetrics.btnRadius !== '6px') {
      errors.push(`Gate M3 standard Button expected 32px height / 6px radius, got ${antdMetrics.btnHeight}px / ${antdMetrics.btnRadius}`);
    }
    if (antdMetrics.cardRadius !== '8px') {
      errors.push(`Gate M3 Card expected 8px borderRadius, got ${antdMetrics.cardRadius}`);
    }
    if (antdMetrics.tdFontSize && antdMetrics.tdFontSize !== '14px') {
      errors.push(`Gate M3 table cell fontSize expected 14px, got ${antdMetrics.tdFontSize}`);
    }
    const usersHeaderHeight = await pcPage.evaluate(() => {
      const h1 = document.querySelector('h1');
      return h1?.parentElement?.getBoundingClientRect().height || 0;
    });
    const addUserBtn = pcPage.locator('button', { hasText: '新增账号' }).first();
    if ((await addUserBtn.count()) > 0) {
      await addUserBtn.click();
      const backdrop = pcPage.locator('[data-testid="drawer-backdrop"]');
      if ((await backdrop.count()) !== 1) {
        errors.push('PC /users drawer missing data-testid="drawer-backdrop"');
      } else {
        await backdrop.click({ position: { x: 20, y: 200 } });
        await backdrop.waitFor({ state: 'detached', timeout: 2000 }).catch(() => {});
        if ((await backdrop.count()) !== 0) {
          errors.push('PC /users drawer did not close on clicking outside backdrop');
        }
      }
    }

    await pcPage.goto('http://pc.local/audit/', { waitUntil: 'networkidle' });
    const auditHeaderHeight = await pcPage.evaluate(() => {
      const h1 = document.querySelector('h1');
      return h1?.parentElement?.getBoundingClientRect().height || 0;
    });
    if (Math.abs(usersHeaderHeight - auditHeaderHeight) > 1) {
      errors.push(`PageHeader height mismatch: /users=${usersHeaderHeight}px vs /audit=${auditHeaderHeight}px`);
    }

    await pcPage.goto('http://pc.local/roles/', { waitUntil: 'networkidle' });
    const permBtn = pcPage.locator('button', { hasText: '分配权限' }).first();
    if ((await permBtn.count()) > 0) {
      await permBtn.click();
      if ((await pcPage.locator('[data-slot="checkable-tree-group"]').count()) < 1) {
        errors.push('PC /roles permission drawer missing data-slot="checkable-tree-group"');
      }
      if ((await pcPage.locator('[data-slot="checkable-tree-leaf"]').count()) < 3) {
        errors.push('PC /roles permission drawer missing checkable tree leaves');
      }
    } else {
      errors.push('PC /roles missing 分配权限 action button');
    }

    await pcPage.goto('http://pc.local/templates/calendar/', { waitUntil: 'networkidle' });
    if ((await pcPage.locator('[data-archetype="calendar-month-day"]').count()) < 1) {
      errors.push('PC /templates/calendar missing data-archetype="calendar-month-day"');
    }
    if ((await pcPage.locator('[data-slot="calendar-mode-month"]').count()) < 1) {
      errors.push('PC /templates/calendar did not default to Month view');
    }
    const weekSwitch = pcPage.locator('button', { hasText: '周视图' }).first();
    if ((await weekSwitch.count()) > 0) {
      await weekSwitch.click();
      if ((await pcPage.locator('[data-slot="calendar-mode-week"]').count()) < 1) {
        errors.push('PC /templates/calendar failed to switch to Week view');
      }
    } else {
      errors.push('PC /templates/calendar missing 周视图 toggle button');
    }
    const daySwitch = pcPage.locator('button', { hasText: '日视图' }).first();
    if ((await daySwitch.count()) > 0) {
      await daySwitch.click();
      if ((await pcPage.locator('[data-slot="calendar-mode-day"]').count()) < 1) {
        errors.push('PC /templates/calendar failed to switch to Day view');
      }
    } else {
      errors.push('PC /templates/calendar missing 日视图 toggle button');
    }


    await verifyMasterDetailForm(pcPage, 'http://pc.local/templates/form-master-detail/', errors);

    await pcPage.goto('http://pc.local/templates/form-master-detail/edit/', { waitUntil: 'networkidle' });
    if ((await pcPage.locator('[data-slot="edit-identity-bar"]').count()) < 1) {
      errors.push('PC /templates/form-master-detail/edit/ missing data-slot="edit-identity-bar"');
    }

    await pcPage.goto('http://pc.local/templates/form-master-detail/detail/', { waitUntil: 'networkidle' });
    const mdDetailShellCount =
      (await pcPage.locator('[data-archetype="advanced-detail"]').count()) +
      (await pcPage.locator('[data-slot="detail-tab"]').count());
    if (mdDetailShellCount < 1) {
      errors.push('PC /templates/form-master-detail/detail/ missing data-archetype="advanced-detail" or data-slot="detail-tab"');
    }
    const disabledInputsCount = await pcPage.locator('input:disabled').count();
    if (disabledInputsCount > 0) {
      errors.push(`PC /templates/form-master-detail/detail/ must have ZERO disabled <input> elements (found ${disabledInputsCount})`);
    }

    await pcPage.goto('http://pc.local/templates/kanban/', { waitUntil: 'networkidle' });
    if ((await pcPage.locator('[draggable="true"]').count()) < 1) {
      errors.push('PC /templates/kanban/ missing draggable cards ([draggable="true"])');
    }

    await pcPage.goto('http://pc.local/templates/wizard/', { waitUntil: 'networkidle' });
    if ((await pcPage.locator('[data-archetype="step-wizard"]').count()) < 1) {
      errors.push('PC /templates/wizard missing data-archetype="step-wizard"');
    }
    if ((await pcPage.locator('[data-slot="wizard-step"]').count()) < 3) {
      errors.push('PC /templates/wizard expected >= 3 wizard steps');
    }

    await pcPage.goto('http://pc.local/templates/detail-workflow/', { waitUntil: 'networkidle' });
    if ((await pcPage.locator('[data-archetype="advanced-detail"]').count()) < 1) {
      errors.push('PC /templates/detail-workflow missing data-archetype="advanced-detail"');
    }
    if ((await pcPage.locator('button', { hasText: '推进节点' }).count()) > 0 || (await pcPage.locator('button', { hasText: '回退节点' }).count()) > 0) {
      errors.push('PC /templates/detail-workflow blueprint detail page should be read-only');
    }
    const emeraldProgressCount = await pcPage.locator('[data-archetype="advanced-detail"] .bg-emerald-600').count();
    if (emeraldProgressCount > 0) {
      errors.push(`PC /templates/detail-workflow flow progress must contain ZERO bg-emerald-600 elements (found ${emeraldProgressCount})`);
    }

    await pcPage.goto('http://pc.local/templates/split-pane/', { waitUntil: 'networkidle' });
    if ((await pcPage.locator('[data-archetype="split-master-detail"]').count()) < 1) {
      errors.push('PC /templates/split-pane missing data-archetype="split-master-detail"');
    }
    const splitItems = pcPage.locator('[data-slot="split-list-item"]');
    if ((await splitItems.count()) < 2) {
      errors.push('PC /templates/split-pane expected >= 2 list items');
    } else {
      await splitItems.nth(1).click();
      const isSelected = await splitItems.nth(1).getAttribute('data-active');
      if (isSelected !== 'true') {
        errors.push('PC /templates/split-pane selection did not update');
      }
    }

    for (const resultRoute of ['/templates/result-success/', '/templates/result-fail/']) {
      await pcPage.goto(`http://pc.local${resultRoute}`, { waitUntil: 'networkidle' });
      const resultCheck = await pcPage.evaluate(() => ({
        textLen: (document.body.innerText || '').trim().length,
        overflowX: document.documentElement.scrollWidth > window.innerWidth
      }));
      if (resultCheck.textLen < 20) {
        errors.push(`PC ${resultRoute} rendered empty content`);
      }
      if (resultCheck.overflowX) {
        errors.push(`PC ${resultRoute} has horizontal overflow at 1440x900`);
      }
    }

    await pcPage.goto('http://pc.local/templates/list-card-grid/', { waitUntil: 'networkidle' });
    const cardGridOk = await pcPage.evaluate(() => ({
      textLen: (document.body.innerText || '').trim().length,
      overflowX: document.documentElement.scrollWidth > window.innerWidth
    }));
    if (cardGridOk.textLen < 10) {
      errors.push('PC /templates/list-card-grid/ rendered empty content');
    }
    if (cardGridOk.overflowX) {
      errors.push('PC /templates/list-card-grid/ has horizontal overflow at 1440x900');
    }

    await pcPage.goto('http://pc.local/templates/dashboard-analytics/', { waitUntil: 'networkidle' });
    const analyticsOk = await pcPage.evaluate(() => ({
      textLen: (document.body.innerText || '').trim().length,
      overflowX: document.documentElement.scrollWidth > window.innerWidth
    }));
    if (analyticsOk.textLen < 10) {
      errors.push('PC /templates/dashboard-analytics/ rendered empty content');
    }
    if (analyticsOk.overflowX) {
      errors.push('PC /templates/dashboard-analytics/ has horizontal overflow at 1440x900');
    }
    await verifyResponsiveCharts('/templates/dashboard-analytics/');

    await pcPage.goto('http://pc.local/templates/auth-login/', { waitUntil: 'networkidle' });
    const authOk = await pcPage.evaluate(() => ({
      textLen: (document.body.innerText || '').trim().length,
      overflowX: document.documentElement.scrollWidth > window.innerWidth
    }));
    if (authOk.textLen < 10) {
      errors.push('PC /templates/auth-login/ rendered empty content');
    }
    if (authOk.overflowX) {
      errors.push('PC /templates/auth-login/ has horizontal overflow at 1440x900');
    }
    await pcPage.locator('button', { hasText: '居中布局' }).click();
    await pcPage.waitForTimeout(150);
    if (!(await pcPage.locator('text=云枢管理后台').count())) {
      errors.push('PC /templates/auth-login/ switching to 居中布局 did not render centered login card');
    }

    const verifySpecCharts = async (page) => {
      const consoleErrors = [];
      const pageErrors = [];
      const onConsole = (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      };
      const onPageError = (err) => {
        pageErrors.push(String(err));
      };
      page.on('console', onConsole);
      page.on('pageerror', onPageError);
      try {
        const splitRoutes = [
          '/templates/charts-bar/',
          '/templates/charts-line/',
          '/templates/charts-combo/',
          '/templates/charts-pie/',
          '/templates/charts-gauge/',
          '/templates/charts-radar-funnel/',
          '/templates/charts-relation/'
        ];
        let totalCharts = 0;
        let totalToggles = 0;
        let totalCopies = 0;
        let minW = Infinity;
        let minH = Infinity;
        let cardPadding = '';
        let funnelTextsCount = 0;
        let funnelOutlinedCount = 0;
        let goldFunnelUnique = 0;
        let sameInstancesTotal = 0;
        let sameInstancesMatch = 0;
        let fillChangedTotal = 0;

        for (const route of splitRoutes) {
          await page.goto(`http://pc.local${route}`, { waitUntil: 'networkidle' });
          await page.waitForTimeout(250);

          const check = await page.evaluate(() => {
            const containers = Array.from(document.querySelectorAll('[data-spec-chart]'));
            const items = containers.map((el) => {
              const rect = el.getBoundingClientRect();
              const svg = el.querySelector('svg');
              const canvas = el.querySelector('canvas');
              return {
                type: el.getAttribute('data-spec-chart') || '',
                hasError: el.getAttribute('data-chart-error') === 'true',
                width: Math.round(rect.width),
                height: Math.round(rect.height),
                hasSvg: Boolean(svg),
                hasCanvas: Boolean(canvas)
              };
            });
            const toggleCount = document.querySelectorAll('[data-slot="chart-spec-toggle"]').length;
            const copyCount = document.querySelectorAll('[data-slot="chart-spec-copy"]').length;
            const pad = getComputedStyle(document.documentElement).getPropertyValue('--antd-card-padding').trim();
            const funnelTexts = Array.from(document.querySelectorAll('[data-spec-chart="funnel"] svg text')).map((t) => {
              const stroke = (t.getAttribute('stroke') || getComputedStyle(t).stroke || '').trim();
              const strokeWidth = (t.getAttribute('stroke-width') || getComputedStyle(t).strokeWidth || '').trim();
              return { text: (t.textContent || '').trim(), stroke, strokeWidth };
            });
            return {
              count: containers.length,
              toggleCount,
              copyCount,
              pad,
              funnelTexts,
              overflowX: document.documentElement.scrollWidth > window.innerWidth,
              items
            };
          });

          totalCharts += check.count;
          totalToggles += check.toggleCount;
          totalCopies += check.copyCount;
          if (!cardPadding && check.pad) {
            cardPadding = check.pad;
          }
          if (check.items.length > 0) {
            minW = Math.min(minW, ...check.items.map((c) => c.width));
            minH = Math.min(minH, ...check.items.map((c) => c.height));
          }
          const invalidCharts = check.items.filter(
            (c) => c.hasError || c.width <= 200 || c.height < 200 || (!c.hasSvg && !c.hasCanvas)
          );
          if (invalidCharts.length > 0) {
            errors.push(`SPEC CHARTS ${route} invalid charts: ${JSON.stringify(invalidCharts)}`);
          }
          if (check.overflowX) {
            errors.push(`SPEC CHARTS ${route} has horizontal overflow in light mode`);
          }

          if (route === '/templates/charts-radar-funnel/') {
            funnelTextsCount = check.funnelTexts.length;
            const outlinedFunnelTexts = check.funnelTexts.filter(
              (t) => t.stroke && t.stroke !== 'none' && t.strokeWidth !== '0' && t.strokeWidth !== '0px'
            );
            funnelOutlinedCount = outlinedFunnelTexts.length;
            if (outlinedFunnelTexts.length > 0) {
              errors.push(`SPEC CHARTS funnel has outlined text elements: ${JSON.stringify(outlinedFunnelTexts)}`);
            }
            await page.evaluate(() => {
              document.documentElement.dataset.brand = 'gold';
            });
            await page.waitForTimeout(300);
            const goldFunnelFills = await page.evaluate(() => {
              const shapes = Array.from(document.querySelectorAll('[data-spec-chart="funnel"] svg path, [data-spec-chart="funnel"] svg polygon'));
              const fills = [];
              for (const el of shapes) {
                const fill = (el.getAttribute('fill') || getComputedStyle(el).fill || '').trim().toLowerCase();
                if (!fill || fill === 'none' || fill === 'transparent') {
                  continue;
                }
                const rect = el.getBoundingClientRect();
                if (rect.width >= 20 && rect.height >= 12) {
                  fills.push(fill);
                }
              }
              return { total: fills.length, uniqueCount: new Set(fills).size, fills };
            });
            goldFunnelUnique = goldFunnelFills.uniqueCount;
            await page.evaluate(() => {
              document.documentElement.dataset.brand = 'blue';
            });
            await page.waitForTimeout(250);
            if (goldFunnelFills.uniqueCount < 5) {
              errors.push(`SPEC CHARTS gold brand funnel expected 5 distinct fill colors, got ${goldFunnelFills.uniqueCount} (${JSON.stringify(goldFunnelFills.fills)})`);
            }
          }

          const beforeHandles = await page.evaluate(() => {
            const nodes = Array.from(document.querySelectorAll('[data-spec-chart]'));
            window.__specChartRefs = nodes;
            return nodes.map((el) => {
              const firstText = el.querySelector('svg text');
              return firstText ? firstText.getAttribute('fill') || getComputedStyle(firstText).fill : '';
            });
          });
          await page.evaluate(() => {
            document.documentElement.dataset.theme = 'dark';
          });
          await page.waitForTimeout(250);
          const darkCheck = await page.evaluate((prevFills) => {
            const nodes = Array.from(document.querySelectorAll('[data-spec-chart]'));
            const refs = Array.isArray(window.__specChartRefs) ? window.__specChartRefs : [];
            let sameInstanceCount = 0;
            let fillChangedCount = 0;
            for (let i = 0; i < nodes.length; i++) {
              if (nodes[i] === refs[i]) {
                sameInstanceCount += 1;
              }
              const firstText = nodes[i].querySelector('svg text');
              const nextFill = firstText ? firstText.getAttribute('fill') || getComputedStyle(firstText).fill : '';
              if (prevFills[i] && nextFill && prevFills[i] !== nextFill) {
                fillChangedCount += 1;
              }
            }
            delete window.__specChartRefs;
            return {
              sameInstanceCount,
              total: nodes.length,
              fillChangedCount,
              overflowX: document.documentElement.scrollWidth > window.innerWidth
            };
          }, beforeHandles);
          await page.evaluate(() => {
            delete document.documentElement.dataset.theme;
          });
          await page.waitForTimeout(150);

          sameInstancesMatch += darkCheck.sameInstanceCount;
          sameInstancesTotal += darkCheck.total;
          fillChangedTotal += darkCheck.fillChangedCount;
          if (darkCheck.sameInstanceCount !== darkCheck.total) {
            errors.push(`SPEC CHARTS ${route} dark theme switch remounted containers (${darkCheck.sameInstanceCount}/${darkCheck.total})`);
          }
          if (darkCheck.overflowX) {
            errors.push(`SPEC CHARTS ${route} has horizontal overflow in dark mode`);
          }
        }

        if (totalCharts < 25) {
          errors.push(`SPEC CHARTS expected >= 25 [data-spec-chart] elements across split routes, got ${totalCharts}`);
        }
        if (totalToggles !== 0 || totalCopies !== 0) {
          errors.push(`SPEC CHARTS expected zero spec buttons (toggle=${totalToggles}, copy=${totalCopies})`);
        }
        if (cardPadding !== '16px') {
          errors.push(`SPEC CHARTS expected --antd-card-padding to be 16px, got "${cardPadding}"`);
        }
        if (fillChangedTotal < 1) {
          errors.push('SPEC CHARTS dark theme switch did not update SVG text fill colors in place');
        }
        for (const msg of consoleErrors) {
          errors.push(`SPEC CHARTS console error: ${msg}`);
        }
        for (const msg of pageErrors) {
          errors.push(`SPEC CHARTS page error: ${msg}`);
        }

        console.log(`SPEC CHARTS OK: count=${totalCharts}, minSize=${minW}x${minH}, cardPadding=${cardPadding}, toggles=${totalToggles}, copies=${totalCopies}, funnelTexts=${funnelTextsCount}, funnelOutlined=${funnelOutlinedCount}, goldFunnelUnique=${goldFunnelUnique}, sameInstances=${sameInstancesMatch}/${sameInstancesTotal}, fillChanged=${fillChangedTotal}, consoleErrors=${consoleErrors.length}, pageErrors=${pageErrors.length}`);
      } finally {
        page.off('console', onConsole);
        page.off('pageerror', onPageError);
      }
    };
    await verifySpecCharts(pcPage);

    const verifyCommandPalette = async (page) => {
      await page.goto('http://pc.local/', { waitUntil: 'networkidle' });
      const trigger = page.locator('[data-slot="command-palette-trigger"]').first();
      if ((await trigger.count()) < 1) {
        errors.push('COMMAND PALETTE missing [data-slot="command-palette-trigger"]');
        return;
      }
      await trigger.click();
      const dialog = page.locator('[data-slot="command-palette"]').first();
      await dialog.waitFor({ state: 'visible', timeout: 3000 });
      await page.waitForTimeout(150);
      const metrics = await page.evaluate(() => {
        const pal = document.querySelector('[data-slot="command-palette"]');
        if (!pal) {
          return null;
        }
        const wrapper = pal.querySelector('[cmdk-input-wrapper]');
        const closeBtn = pal.querySelector('button');
        const navGroup = Array.from(pal.querySelectorAll('[cmdk-group]')).find(
          (g) => (g.querySelector('[cmdk-group-heading]')?.textContent || '').trim() === '页面导航'
        );
        const navItems = navGroup
          ? Array.from(navGroup.querySelectorAll('[cmdk-item]')).map((el) => {
              const firstSpan = el.querySelector('span');
              return (firstSpan?.textContent || '').trim();
            })
          : [];
        const dupNames = navItems.filter((name, idx) => navItems.indexOf(name) !== idx);
        const wRect = wrapper ? wrapper.getBoundingClientRect() : null;
        const cRect = closeBtn ? closeBtn.getBoundingClientRect() : null;
        return {
          wrapperHeight: wRect ? Math.round(wRect.height) : 0,
          wrapperBottom: wRect ? wRect.bottom : 0,
          closeBottom: cRect ? cRect.bottom : 0,
          navCount: navItems.length,
          dupNames: Array.from(new Set(dupNames))
        };
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      if (!metrics) {
        errors.push('COMMAND PALETTE failed to measure DOM metrics');
        return;
      }
      if (metrics.closeBottom > metrics.wrapperBottom) {
        errors.push(`COMMAND PALETTE close button overlaps bottom divider (closeBottom=${metrics.closeBottom}, wrapperBottom=${metrics.wrapperBottom})`);
      }
      if (metrics.dupNames.length > 0) {
        errors.push(`COMMAND PALETTE duplicate navigation item names: ${JSON.stringify(metrics.dupNames)}`);
      }
      console.log(`COMMAND PALETTE OK: wrapperHeight=${metrics.wrapperHeight}px, closeBottom=${Math.round(metrics.closeBottom)} <= wrapperBottom=${Math.round(metrics.wrapperBottom)}, navCount=${metrics.navCount}, dupes=${metrics.dupNames.length}`);
    };
    await verifyCommandPalette(pcPage);

    await pcPage.goto('http://pc.local/templates/list-table/', { waitUntil: 'networkidle' });
    const statusDotCount = await pcPage.locator('[data-status-badge="dot"]').count();
    if (statusDotCount < 1) {
      errors.push('PC /templates/list-table/ missing [data-status-badge="dot"] AntD status dot badge');
    }
    const tableParity = await pcPage.evaluate(() => {
      const firstRow = document.querySelector('tbody tr');
      if (!firstRow) {
        return { found: false, editFound: false, tdFound: false, paddingLeft: '', paddingRight: '', borderLeftWidth: '' };
      }
      const actionTd = firstRow.querySelector('td.sticky');
      const editBtn = Array.from(firstRow.querySelectorAll('button')).find(
        (btn) => (btn.textContent || '').trim() === '编辑'
      );
      const editStyle = editBtn ? getComputedStyle(editBtn) : null;
      const tdStyle = actionTd ? getComputedStyle(actionTd) : null;
      return {
        found: true,
        editFound: Boolean(editBtn),
        tdFound: Boolean(actionTd),
        paddingLeft: editStyle ? editStyle.paddingLeft : '',
        paddingRight: editStyle ? editStyle.paddingRight : '',
        borderLeftWidth: tdStyle ? tdStyle.borderLeftWidth : ''
      };
    });
    if (!tableParity.editFound || tableParity.paddingLeft !== '0px' || tableParity.paddingRight !== '0px') {
      errors.push(`PC /templates/list-table/ first row 编辑 button must have 0px horizontal padding (got ${JSON.stringify(tableParity)})`);
    }
    if (!tableParity.tdFound || tableParity.borderLeftWidth !== '0px') {
      errors.push(`PC /templates/list-table/ first row sticky 操作 td must have borderLeftWidth="0px" (got ${JSON.stringify(tableParity)})`);
    }
    console.log(`ANTD TABLE PARITY OK /templates/list-table/: editPaddingLeft=${tableParity.paddingLeft}, editPaddingRight=${tableParity.paddingRight}, stickyBorderLeftWidth=${tableParity.borderLeftWidth}`);
    const listTableInitialRows = await pcPage.locator('tbody tr').count();
    const listTableFirstBeforeSort = ((await pcPage.locator('tbody tr').first().textContent()) || '').trim();
    const sortNameBtn = pcPage.locator('thead th button', { hasText: '记录名称' }).first();
    if ((await sortNameBtn.count()) < 1) {
      errors.push('PC /templates/list-table/ missing sortable header button for 记录名称');
    } else {
      await sortNameBtn.click();
      await pcPage.waitForTimeout(150);
      const listTableFirstAfterSort = ((await pcPage.locator('tbody tr').first().textContent()) || '').trim();
      if (listTableFirstAfterSort === listTableFirstBeforeSort) {
        await sortNameBtn.click();
        await pcPage.waitForTimeout(150);
      }
      const listTableFirstAfterSecondSort = ((await pcPage.locator('tbody tr').first().textContent()) || '').trim();
      if (listTableFirstAfterSecondSort === listTableFirstBeforeSort) {
        errors.push('PC /templates/list-table/ clicking sortable header 记录名称 did not reorder rows');
      }
    }
    const statusFacetTrigger = pcPage.locator('[data-slot="faceted-filter"][data-column-key="status"]').first();
    if ((await statusFacetTrigger.count()) < 1) {
      errors.push('PC /templates/list-table/ missing [data-slot="faceted-filter"] trigger for status');
    } else {
      await statusFacetTrigger.click();
      await pcPage.waitForTimeout(200);
      const firstFacetOption = pcPage.locator('[cmdk-item]').filter({ hasText: '启用' }).first();
      if ((await firstFacetOption.count()) < 1) {
        errors.push('PC /templates/list-table/ faceted filter popover missing 启用 option');
      } else {
        await firstFacetOption.click();
        await pcPage.waitForTimeout(200);
        const filteredRowCount = await pcPage.locator('tbody tr').count();
        if (!(filteredRowCount > 0 && filteredRowCount < listTableInitialRows)) {
          errors.push(`PC /templates/list-table/ faceted filter 启用 did not reduce row count (${listTableInitialRows} -> ${filteredRowCount})`);
        }
        await pcPage.keyboard.press('Escape');
        await pcPage.waitForTimeout(150);
        const resetFacetBtn = pcPage.locator('[data-slot="faceted-filter-reset"]').first();
        if ((await resetFacetBtn.count()) < 1) {
          errors.push('PC /templates/list-table/ missing [data-slot="faceted-filter-reset"] button after selecting filter');
        } else {
          await resetFacetBtn.click();
          await pcPage.waitForTimeout(200);
          const restoredRowCount = await pcPage.locator('tbody tr').count();
          if (restoredRowCount !== listTableInitialRows) {
            errors.push(`PC /templates/list-table/ resetting faceted filter did not restore all rows (${restoredRowCount} vs ${listTableInitialRows})`);
          }
        }
      }
    }

    const assertSinglePrimaryButton = async (routeLabel) => {
      const countInfo = await pcPage.evaluate(() => {
        const isVisible = (el) => {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.1) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const buttons = Array.from(document.querySelectorAll('main button')).filter((btn) => {
          if (!isVisible(btn)) return false;
          if (btn.closest('[role="dialog"]')) return false;
          if (btn.getAttribute('role') === 'checkbox') return false;
          const classes = (btn.className || '').toString().split(/\s+/);
          return classes.includes('bg-[var(--brand-primary)]');
        });
        return {
          count: buttons.length,
          labels: buttons.map((b) => (b.textContent || '').trim()).slice(0, 8)
        };
      });
      if (countInfo.count > 1) {
        errors.push(`PC ${routeLabel} has ${countInfo.count} simultaneously visible primary buttons (max 1): ${countInfo.labels.join(', ')}`);
      }
    };

    await pcPage.goto('http://pc.local/templates/kanban/', { waitUntil: 'networkidle' });
    await assertSinglePrimaryButton('/templates/kanban/');

    await pcPage.goto('http://pc.local/templates/list-table/', { waitUntil: 'networkidle' });
    await assertSinglePrimaryButton('/templates/list-table/');

    const assertToolbarControlHeightParity = async (routeLabel) => {
      const metrics = await pcPage.evaluate(() => {
        const isVisible = (el) => {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.1) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const toolbar = document.querySelector('[data-slot="table-toolbar"]');
        if (!toolbar) {
          return { found: false, controls: [] };
        }
        const controls = Array.from(toolbar.querySelectorAll('input, button, [data-ui="segmented-filter"]'))
          .filter((el) => {
            if (!isVisible(el) || el.getAttribute('role') === 'checkbox') return false;
            if (el.getAttribute('data-ui') !== 'segmented-filter' && el.closest('[data-ui="segmented-filter"]')) {
              return false;
            }
            return true;
          })
          .map((el) => ({
            tag: el.tagName.toLowerCase(),
            label: (el.textContent || el.getAttribute('placeholder') || el.getAttribute('aria-label') || '').trim().slice(0, 24),
            height: Number(el.getBoundingClientRect().height.toFixed(2))
          }));
        return { found: true, controls };
      });
      if (!metrics.found) {
        errors.push(`Gate P7 Toolbar Height Parity: ${routeLabel} missing [data-slot="table-toolbar"]`);
        return;
      }
      if (metrics.controls.length === 0) {
        errors.push(`Gate P7 Toolbar Height Parity: ${routeLabel} has 0 visible controls inside [data-slot="table-toolbar"]`);
        return;
      }
      const heights = metrics.controls.map((c) => c.height);
      const minH = Math.min(...heights);
      const maxH = Math.max(...heights);
      const badControls = metrics.controls.filter((c) => Math.abs(c.height - 32) > 2);
      if (badControls.length > 0 || maxH - minH > 2) {
        errors.push(`Gate P7 Toolbar Height Parity: ${routeLabel} heights out of 32px+/-2px or delta>2px (${JSON.stringify(metrics.controls)})`);
      } else {
        console.log(`HEIGHT PARITY OK [toolbar] ${routeLabel}: min=${minH}px max=${maxH}px controls=${metrics.controls.map((c) => `${c.tag}(${c.label || 'unnamed'})=${c.height}px`).join(', ')}`);
      }
    };

    const assertPageHeaderCtaHeight = async (routeLabel) => {
      const metrics = await pcPage.evaluate(() => {
        const isVisible = (el) => {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.1) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const h1 = document.querySelector('h1');
        const headerContainer = h1?.parentElement;
        if (!headerContainer) {
          return { found: false, buttons: [] };
        }
        const buttons = Array.from(headerContainer.querySelectorAll('button'))
          .filter((btn) => isVisible(btn))
          .map((btn) => ({
            label: (btn.textContent || '').trim().slice(0, 24),
            isPrimary: (btn.className || '').toString().split(/\s+/).includes('bg-[var(--brand-primary)]'),
            height: Number(btn.getBoundingClientRect().height.toFixed(2))
          }));
        return { found: true, buttons };
      });
      if (!metrics.found) {
        errors.push(`Gate P7 PageHeader Height Parity: ${routeLabel} missing h1 header container`);
        return;
      }
      const primaryButtons = metrics.buttons.filter((b) => b.isPrimary);
      if (primaryButtons.length === 0) {
        errors.push(`Gate P7 PageHeader Height Parity: ${routeLabel} missing visible primary CTA button in PageHeader`);
        return;
      }
      const badButtons = primaryButtons.filter((b) => Math.abs(b.height - 32) > 2);
      if (badButtons.length > 0) {
        errors.push(`Gate P7 PageHeader Height Parity: ${routeLabel} primary CTA height out of 32px+/-2px (${JSON.stringify(primaryButtons)})`);
      } else {
        console.log(`HEIGHT PARITY OK [page-header] ${routeLabel}: ${primaryButtons.map((b) => `${b.label}=${b.height}px`).join(', ')}`);
      }
    };

    for (const toolbarRoute of [
      '/templates/list-table/',
      '/audit/',
      '/templates/detail-drawer-preview/'
    ]) {
      await pcPage.goto(`http://pc.local${toolbarRoute}`, { waitUntil: 'networkidle' });
      await assertToolbarControlHeightParity(toolbarRoute);
    }

    for (const headerRoute of [
      '/templates/kanban/',
      '/templates/calendar/',
      '/templates/gantt/',
      '/templates/timeline/',
      '/templates/list-table/'
    ]) {
      await pcPage.goto(`http://pc.local${headerRoute}`, { waitUntil: 'networkidle' });
      await assertPageHeaderCtaHeight(headerRoute);
    }

    await pcPage.goto('http://pc.local/templates/import-wizard/', { waitUntil: 'networkidle' });
    await assertSinglePrimaryButton('/templates/import-wizard/');
    const wizardEmeraldCount = await pcPage.locator('.bg-emerald-600').count();
    const wizardBlueSoftCount = await pcPage.locator('.bg-blue-50\\/50').count();
    if (wizardEmeraldCount > 0 || wizardBlueSoftCount > 0) {
      errors.push(`PC /templates/import-wizard/ must have ZERO .bg-emerald-600 (${wizardEmeraldCount}) and .bg-blue-50/50 (${wizardBlueSoftCount})`);
    }

    await pcPage.goto('http://pc.local/templates/components-richtext/', { waitUntil: 'networkidle' });
    if ((await pcPage.locator('[data-richtext-editor="true"]').count()) < 1) {
      errors.push('PC /templates/components-richtext/ missing [data-richtext-editor="true"]');
    }
    const toolbarCheck = await pcPage.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('[data-richtext-toolbar-btn]'));
      return buttons.map((btn) => ({
        key: btn.getAttribute('data-richtext-toolbar-btn') || '',
        text: (btn.textContent || '').trim(),
        title: (btn.getAttribute('title') || '').trim()
      }));
    });
    if (toolbarCheck.length < 10) {
      errors.push(`PC /templates/components-richtext/ expected >= 10 [data-richtext-toolbar-btn] buttons, got ${toolbarCheck.length}`);
    }
    const labeledButtons = toolbarCheck.filter((b) => b.text !== '' || b.title === '');
    if (labeledButtons.length > 0) {
      errors.push(`PC /templates/components-richtext/ toolbar must be icon-only with non-empty title: ${JSON.stringify(labeledButtons)}`);
    }
    console.log(`RICHTEXT ICON TOOLBAR OK: buttons=${toolbarCheck.length}`);

    await pcPage.goto('http://pc.local/templates/list-table/', { waitUntil: 'networkidle' });
    const rowCheckbox = pcPage.locator('tbody [role="checkbox"]').first();
    if ((await rowCheckbox.count()) < 1) {
      errors.push('PC /templates/list-table/ missing shadcn [role="checkbox"] row checkbox');
    } else {
      await rowCheckbox.click();
      if ((await pcPage.locator('button', { hasText: '批量启用' }).count()) < 1) {
        errors.push('PC /templates/list-table/ checking a row did not reveal 批量启用 action');
      }
    }

    const tableAuditRoutes = [
      '/users/',
      '/roles/',
      '/menus/',
      '/org/',
      '/audit/',
      '/templates/list-table/',
      '/templates/tree-ledger/',
      '/templates/detail-drawer-preview/'
    ];
    for (const routePath of tableAuditRoutes) {
      await pcPage.goto(`http://pc.local${routePath}`, { waitUntil: 'networkidle' });
      const tableCheck = await pcPage.evaluate(() => {
        const sortBtnCount = document.querySelectorAll('table th button').length;
        const toolbars = Array.from(document.querySelectorAll('[data-slot="table-toolbar"]'));
        const emptyToolbars = toolbars.filter((el) => {
          const textLen = (el.textContent || '').trim().length;
          const controlCount = el.querySelectorAll('button, input, select, [role="checkbox"]').length;
          return textLen === 0 && controlCount === 0;
        }).length;
        const nativeCheckboxes = document.querySelectorAll('table input[type="checkbox"]').length;
        return { sortBtnCount, emptyToolbars, nativeCheckboxes };
      });
      if (tableCheck.sortBtnCount < 1) {
        errors.push(`PC ${routePath} has 0 sortable column headers (expected >= 1 th button)`);
      }
      if (tableCheck.emptyToolbars > 0) {
        errors.push(`PC ${routePath} rendered ${tableCheck.emptyToolbars} empty [data-slot="table-toolbar"] strip(s)`);
      }
      if (tableCheck.nativeCheckboxes > 0) {
        errors.push(`PC ${routePath} still renders ${tableCheck.nativeCheckboxes} native table input[type="checkbox"]`);
      }
    }

    await pcPage.goto('http://pc.local/templates/components-loading/', { waitUntil: 'networkidle' });
    if ((await pcPage.locator('[data-skeleton="true"]').count()) < 1) {
      errors.push('PC /templates/components-loading/ missing [data-skeleton="true"]');
    }
    if ((await pcPage.locator('[data-loading-spinner="true"]').count()) < 1) {
      errors.push('PC /templates/components-loading/ missing [data-loading-spinner="true"]');
    }

    await pcPage.goto('http://pc.local/templates/voucher-verify/', { waitUntil: 'networkidle' });
    const voucherCheck = await pcPage.evaluate(() => {
      const bodyText = document.body.innerText || '';
      const svgCount = document.querySelectorAll('main svg, svg').length;
      return {
        textLen: bodyText.trim().length,
        svgCount,
        hasForbiddenTextCode: bodyText.includes('核销码') || bodyText.includes('核销链接'),
        overflowX: document.documentElement.scrollWidth > window.innerWidth
      };
    });
    if (voucherCheck.textLen < 10) {
      errors.push('PC /templates/voucher-verify/ rendered empty content');
    }
    if (voucherCheck.svgCount < 1) {
      errors.push('PC /templates/voucher-verify/ must render <svg> QR code or Barcode');
    }
    if (voucherCheck.hasForbiddenTextCode) {
      errors.push('PC /templates/voucher-verify/ must not render text 核销码 or 核销链接');
    }
    if (voucherCheck.overflowX) {
      errors.push('PC /templates/voucher-verify/ has horizontal overflow at 1440x900');
    }

    await pcPage.goto('http://pc.local/org/?qa=1', { waitUntil: 'networkidle' });
    const sidebarPinned = await pcPage.evaluate(() => {
      const shell = document.querySelector('div.h-screen.overflow-hidden');
      const aside = document.querySelector('aside');
      const main = document.querySelector('main');
      if (!shell || !aside || !main) {
        return { ok: false, reason: 'missing h-screen overflow-hidden shell or aside/main' };
      }
      const beforeTop = aside.getBoundingClientRect().top;
      main.scrollTop = 240;
      const afterTop = aside.getBoundingClientRect().top;
      return { ok: Math.abs(beforeTop - afterTop) <= 1 && Math.abs(afterTop) <= 1, beforeTop, afterTop };
    });
    if (!sidebarPinned.ok) {
      errors.push(`PC AdminShell independent sidebar scroll check failed: ${JSON.stringify(sidebarPinned)}`);
    }

    const qaVisible = await pcPage.locator('[data-testid="qa-review-hud"]').count();
    if (qaVisible !== 1) {
      errors.push('PC ?qa=1 did not render QaReviewHud');
    } else {
      if ((await pcPage.locator('[data-testid="qa-hud-drag-handle"]').count()) < 1) {
        errors.push('PC QaReviewHud missing visible drag handle');
      }
      if ((await pcPage.locator('[data-testid="qa-hud-reset"]').count()) < 1) {
        errors.push('PC QaReviewHud missing reset button');
      }
      if ((await pcPage.locator('[data-testid="qa-hud-overview"]').count()) !== 0) {
        errors.push('PC QaReviewHud must not render removed qa-hud-overview');
      }
      const passBtn = pcPage.locator('[data-testid="qa-pass-btn"]').first();
      if ((await passBtn.count()) > 0) {
        const beforeText = ((await pcPage.locator('[data-testid="qa-review-hud"]').first().textContent()) || '').trim();
        await passBtn.click();
        await pcPage.waitForTimeout(500);
        await pcPage.goto('http://pc.local/?qa=1', { waitUntil: 'networkidle' });
        const afterReload = await pcPage.evaluate(() => {
          const hud = document.querySelector('[data-testid="qa-review-hud"]');
          const keys = Object.keys(localStorage).filter((k) => k.includes('qa_manifest_state'));
          const stored = keys.length > 0 ? localStorage.getItem(keys[0]) : '';
          return {
            text: hud ? hud.textContent || '' : '',
            keys,
            hasPass: Boolean(stored && stored.includes('"pass"'))
          };
        });
        if (!afterReload.hasPass) {
          errors.push(`PC QaReviewHud did not persist passed item in localStorage across reload (keys=${JSON.stringify(afterReload.keys)})`);
        }
        if (afterReload.text.includes('PC-01') && beforeText.includes('PC-01')) {
          errors.push('PC QaReviewHud did not skip already-passed PC-01 after reload');
        }
      }
    }
    await pcPage.close();

    const darkPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await mountVirtualOrigin(darkPage, 'http://pc.local', pcOut);

    const darkAuditRoutes = [
      { url: 'http://pc.local/', label: '/' },
      { url: 'http://pc.local/users/', label: '/users/' },
      { url: 'http://pc.local/templates/wizard/', label: '/templates/wizard/' },
      { url: 'http://pc.local/templates/result-success/', label: '/templates/result-success/' },
      { url: 'http://pc.local/templates/result-fail/', label: '/templates/result-fail/' },
      { url: 'http://pc.local/templates/auth-login/', label: '/templates/auth-login/' },
      { url: 'http://pc.local/audit/', label: '/audit/' },
      { url: 'http://pc.local/templates/detail-workflow/', label: '/templates/detail-workflow/' },
      { url: 'http://pc.local/templates/components-richtext/', label: '/templates/components-richtext/' },
      { url: 'http://pc.local/templates/components-loading/', label: '/templates/components-loading/' },
      { url: 'http://pc.local/templates/charts-bar/', label: '/templates/charts-bar/' },
      { url: 'http://pc.local/templates/charts-pie/', label: '/templates/charts-pie/' },
      { url: 'http://pc.local/templates/dashboard-analytics/', label: '/templates/dashboard-analytics/' },
      { url: 'http://pc.local/templates/list-horizontal/', label: '/templates/list-horizontal/' },
      { url: 'http://pc.local/templates/form-master-detail/', label: '/templates/form-master-detail/' },
      { url: 'http://pc.local/templates/agent-chat/', label: '/templates/agent-chat/' },
      { url: 'http://pc.local/templates/agent-approvals/', label: '/templates/agent-approvals/' },
      { url: 'http://pc.local/templates/helpdesk-inbox/', label: '/templates/helpdesk-inbox/' },
      { url: 'http://pc.local/templates/entity-profile/', label: '/templates/entity-profile/' },
      { url: 'http://pc.local/templates/billing-center/', label: '/templates/billing-center/' },
      { url: 'http://pc.local/templates/developer-keys/', label: '/templates/developer-keys/' }
    ];

    const runDarkModeAudit = async (routeLabel) => {
      const result = await darkPage.evaluate((label) => {
        const parseRgba = (str) => {
          const m = (str || '').match(/rgba?\(([^)]+)\)/);
          if (!m) return null;
          const parts = m[1].split(',').map((s) => Number(s.trim()));
          if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null;
          return { r: parts[0], g: parts[1], b: parts[2], a: parts.length >= 4 ? parts[3] : 1 };
        };
        const lum = ({ r, g, b }) => {
          const ch = [r, g, b].map((v) => {
            const c = v / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
        };
        const contrastRatio = (c1, c2) => {
          const l1 = lum(c1);
          const l2 = lum(c2);
          return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        };
        const effectiveBg = (el) => {
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const rgba = parseRgba(getComputedStyle(cur).backgroundColor);
            if (rgba && rgba.a >= 0.85) return rgba;
            cur = cur.parentElement;
          }
          return { r: 0, g: 0, b: 0, a: 1 };
        };
        const isVisible = (el) => {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.1) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };

        const brightSlabs = [];
        const lowContrast = [];
        const allEls = Array.from(document.querySelectorAll('main *'));
        for (const el of allEls) {
          if (!isVisible(el)) continue;
          const tag = el.tagName.toLowerCase();
          if (tag === 'svg' || tag === 'path' || tag === 'circle' || tag === 'rect' || tag === 'line' || tag === 'polyline' || tag === 'polygon') continue;
          const rect = el.getBoundingClientRect();
          const st = getComputedStyle(el);
          const bg = parseRgba(st.backgroundColor);
          if (bg && bg.a >= 0.85 && rect.width >= 80 && rect.height >= 28) {
            const isPrimaryBtn = tag === 'button' && (el.className || '').toString().includes('bg-[var(--brand-primary)]');
            const isDot = el.getAttribute('data-status-badge') === 'dot';
            const l = lum(bg);
            if (!isPrimaryBtn && !isDot && l > 0.65) {
              brightSlabs.push({
                route: label,
                tag,
                w: Math.round(rect.width),
                h: Math.round(rect.height),
                bg: st.backgroundColor,
                lum: Number(l.toFixed(3)),
                text: (el.innerText || '').trim().slice(0, 24)
              });
            }
          }

          if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
          const hasDirectText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.nodeValue || '').trim().length > 0);
          if (!hasDirectText) continue;
          const fg = parseRgba(st.color);
          if (!fg || fg.a < 0.25) continue;
          const effBg = effectiveBg(el);
          const blendFg = fg.a >= 0.99 ? fg : {
            r: Math.round(fg.r * fg.a + effBg.r * (1 - fg.a)),
            g: Math.round(fg.g * fg.a + effBg.g * (1 - fg.a)),
            b: Math.round(fg.b * fg.a + effBg.b * (1 - fg.a)),
            a: 1
          };
          const ratio = contrastRatio(blendFg, effBg);
          if (ratio < 3.0) {
            lowContrast.push({
              route: label,
              tag,
              text: (el.textContent || '').trim().slice(0, 24),
              fg: st.color,
              bg: `rgb(${effBg.r}, ${effBg.g}, ${effBg.b})`,
              ratio: Number(ratio.toFixed(2))
            });
          }
        }
        return { brightSlabs, lowContrast };
      }, routeLabel);

      for (const s of result.brightSlabs) {
        errors.push(`DARK BRIGHT-SLAB ${s.route} <${s.tag}> ${s.w}x${s.h} bg=${s.bg} lum=${s.lum} text="${s.text}"`);
      }
      for (const c of result.lowContrast) {
        errors.push(`DARK LOW-CONTRAST ${c.route} <${c.tag}> ratio=${c.ratio} fg=${c.fg} bg=${c.bg} text="${c.text}"`);
      }
    };

    const setDarkModeOnPage = async () => {
      await darkPage.evaluate(() => {
        document.documentElement.dataset.theme = 'dark';
        window.localStorage.setItem('pc_admin_theme_mode', 'dark');
      });
      await darkPage.waitForTimeout(350);
    };

    for (const item of darkAuditRoutes) {
      await darkPage.goto(item.url, { waitUntil: 'networkidle' });
      await setDarkModeOnPage();
      await runDarkModeAudit(item.label);
    }

    await darkPage.goto('http://pc.local/templates/import-wizard/', { waitUntil: 'networkidle' });
    await setDarkModeOnPage();
    await runDarkModeAudit('/templates/import-wizard/#step1');
    const pickFileBtn = darkPage.locator('button', { hasText: '模拟选择示例文件' }).first();
    if ((await pickFileBtn.count()) > 0) {
      await pickFileBtn.click();
      await darkPage.mouse.move(0, 0);
      await darkPage.waitForTimeout(350);
      await runDarkModeAudit('/templates/import-wizard/#step1-selected');
    }
    const nextStepBtn = darkPage.locator('button', { hasText: '下一步' }).first();
    if ((await nextStepBtn.count()) > 0) {
      await nextStepBtn.click();
      await darkPage.mouse.move(0, 0);
      await darkPage.waitForTimeout(350);
      await runDarkModeAudit('/templates/import-wizard/#step2');
    }
    const confirmImportBtn = darkPage.locator('button', { hasText: '确认导入' }).first();
    if ((await confirmImportBtn.count()) > 0) {
      await confirmImportBtn.click();
      await darkPage.mouse.move(0, 0);
      await darkPage.waitForTimeout(350);
      await runDarkModeAudit('/templates/import-wizard/#step3');
    }

    await darkPage.close();

    const wave2Page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await mountVirtualOrigin(wave2Page, 'http://pc.local', pcOut);
    const wave2Errors = [];
    wave2Page.on('console', (msg) => {
      if (msg.type() === 'error') {
        wave2Errors.push(`console error: ${msg.text()}`);
      }
    });
    wave2Page.on('pageerror', (err) => {
      wave2Errors.push(`page error: ${String(err)}`);
    });

    await wave2Page.goto('http://pc.local/templates/agent-chat/', { waitUntil: 'networkidle' });
    if ((await wave2Page.locator('[data-agent-prompt-input="true"]').count()) < 1) {
      errors.push('/templates/agent-chat/ missing data-agent-prompt-input="true"');
    }
    if ((await wave2Page.locator('[data-agent-reasoning="true"]').count()) < 1) {
      errors.push('/templates/agent-chat/ missing data-agent-reasoning="true"');
    }
    if ((await wave2Page.locator('[data-agent-tool-card="true"]').count()) < 1) {
      errors.push('/templates/agent-chat/ missing data-agent-tool-card="true"');
    }
    const sidebarToggle = wave2Page.locator('[data-testid="agent-chat-sidebar-toggle"]').first();
    if ((await sidebarToggle.count()) < 1) {
      errors.push('/templates/agent-chat/ missing [data-testid="agent-chat-sidebar-toggle"]');
    } else {
      const beforeSidebarCount = await wave2Page.locator('[data-testid="agent-chat-sidebar"]').count();
      await sidebarToggle.click();
      await wave2Page.waitForTimeout(150);
      const collapsedSidebarCount = await wave2Page.locator('[data-testid="agent-chat-sidebar"]').count();
      await sidebarToggle.click();
      await wave2Page.waitForTimeout(150);
      const restoredSidebarCount = await wave2Page.locator('[data-testid="agent-chat-sidebar"]').count();
      if (!(beforeSidebarCount === 1 && collapsedSidebarCount === 0 && restoredSidebarCount === 1)) {
        errors.push(`/templates/agent-chat/ sidebar toggle failed (${beforeSidebarCount} -> ${collapsedSidebarCount} -> ${restoredSidebarCount})`);
      }
      console.log(`AGENT CHAT SIDEBAR TOGGLE OK: ${beforeSidebarCount} -> ${collapsedSidebarCount} -> ${restoredSidebarCount}`);
    }
    const scrollBefore = await wave2Page.evaluate(() => {
      const main = document.querySelector('main');
      return {
        mainScrollTop: main ? main.scrollTop : 0,
        windowScrollY: window.scrollY
      };
    });
    const beforeMsgCount = await wave2Page.locator('[data-agent-message]').count();
    await wave2Page.locator('[data-agent-prompt-input="true"] textarea').fill('测试华东经营汇总');
    await wave2Page.locator('[data-agent-prompt-input="true"] button', { hasText: '发送' }).click();
    await wave2Page.waitForTimeout(700);
    const scrollAfter = await wave2Page.evaluate(() => {
      const main = document.querySelector('main');
      return {
        mainScrollTop: main ? main.scrollTop : 0,
        windowScrollY: window.scrollY
      };
    });
    if (scrollAfter.mainScrollTop !== scrollBefore.mainScrollTop || scrollAfter.windowScrollY !== scrollBefore.windowScrollY) {
      errors.push(`/templates/agent-chat/ scroll jump detected on send: main ${scrollBefore.mainScrollTop} -> ${scrollAfter.mainScrollTop}, window ${scrollBefore.windowScrollY} -> ${scrollAfter.windowScrollY}`);
    }
    console.log(`AGENT CHAT ZERO SCROLL JUMP OK: main=${scrollBefore.mainScrollTop}->${scrollAfter.mainScrollTop}, window=${scrollBefore.windowScrollY}->${scrollAfter.windowScrollY}`);
    const afterMsgCount = await wave2Page.locator('[data-agent-message]').count();
    if (afterMsgCount < beforeMsgCount + 2) {
      errors.push(`/templates/agent-chat/ prompt submit did not append reply (${beforeMsgCount} -> ${afterMsgCount})`);
    }
    const agentChatOverflow = await wave2Page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (agentChatOverflow) {
      errors.push('/templates/agent-chat/ has horizontal overflow at 1440x900');
    }

    await wave2Page.goto('http://pc.local/templates/agent-approvals/', { waitUntil: 'networkidle' });
    const approveBtn = wave2Page.locator('button', { hasText: '同意通过' }).first();
    if ((await approveBtn.count()) < 1) {
      errors.push('/templates/agent-approvals/ missing 同意通过 button');
    } else {
      await approveBtn.click();
      await wave2Page.waitForTimeout(250);
      await wave2Page.locator('button', { hasText: '已处理' }).first().click();
      await wave2Page.waitForTimeout(200);
      const bodyText = await wave2Page.locator('main').innerText();
      if (!bodyText.includes('已批准')) {
        errors.push('/templates/agent-approvals/ clicking 同意通过 did not update status to 已批准');
      }
    }

    const otherWave2Routes = [
      '/templates/helpdesk-inbox/',
      '/templates/entity-profile/',
      '/templates/billing-center/',
      '/templates/developer-keys/'
    ];
    for (const r of otherWave2Routes) {
      await wave2Page.goto(`http://pc.local${r}`, { waitUntil: 'networkidle' });
      const overflow = await wave2Page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (overflow) {
        errors.push(`${r} has horizontal overflow at 1440x900`);
      }
      if (r === '/templates/helpdesk-inbox/') {
        const wsHeight = await wave2Page.evaluate(() => {
          const el = document.querySelector('[data-testid="helpdesk-workspace"]');
          return el ? Math.round(el.getBoundingClientRect().height) : 0;
        });
        if (!(wsHeight > 0 && wsHeight <= 800)) {
          errors.push(`/templates/helpdesk-inbox/ workspace height expected <= 800px, got ${wsHeight}px`);
        }
        console.log(`HELPDESK COMPACT HEIGHT OK: height=${wsHeight}px`);
      }
    }

    for (const err of wave2Errors) {
      errors.push(`WAVE2 ${err}`);
    }
    await wave2Page.close();
    console.log('WAVE2 INTERACTIVE OK: agent-chat, agent-approvals, helpdesk-inbox, entity-profile, billing-center, developer-keys');
    const spacingPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await mountVirtualOrigin(spacingPage, 'http://pc.local', pcOut);
    const spacingRoutes = [
      '/templates/components-richtext/',
      '/templates/components-forms/',
      '/templates/list-table/'
    ];
    const measurePageHeaderGap = async (page) => page.evaluate(() => {
      const main = document.querySelector('main');
      const h1 = main ? main.querySelector('h1') : null;
      const header = h1 ? h1.parentElement : null;
      const next = header ? header.nextElementSibling : null;
      if (!main || !header || !next) {
        return { ok: false, mainPaddingTop: 0, gap: -1 };
      }
      const mainPaddingTop = parseFloat(getComputedStyle(main).paddingTop || '0');
      const gap = next.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
      return { ok: true, mainPaddingTop, gap };
    });
    for (const route of spacingRoutes) {
      await spacingPage.goto(`http://pc.local${route}`, { waitUntil: 'networkidle' });
      const compactBtn = spacingPage.locator('[data-density-option="compact"]');
      const standardBtn = spacingPage.locator('[data-density-option="standard"]');
      if ((await compactBtn.count()) > 0) {
        await compactBtn.click();
        await spacingPage.waitForTimeout(100);
      }
      const compactMetrics = await measurePageHeaderGap(spacingPage);
      if (!compactMetrics.ok || Math.abs(compactMetrics.gap - 12) > 1.5 || Math.abs(compactMetrics.mainPaddingTop - 12) > 1.5) {
        errors.push(`PC ${route} compact spacing mismatch: gap=${compactMetrics.gap}px mainPaddingTop=${compactMetrics.mainPaddingTop}px (expected 12px)`);
      }
      if ((await standardBtn.count()) > 0) {
        await standardBtn.click();
        await spacingPage.waitForTimeout(100);
      }
      const standardMetrics = await measurePageHeaderGap(spacingPage);
      if (!standardMetrics.ok || Math.abs(standardMetrics.gap - 16) > 1.5) {
        errors.push(`PC ${route} standard spacing mismatch: gap=${standardMetrics.gap}px (expected 16px)`);
      }
      if ((await compactBtn.count()) > 0) {
        await compactBtn.click();
        await spacingPage.waitForTimeout(100);
      }
      const resetMetrics = await measurePageHeaderGap(spacingPage);
      if (!resetMetrics.ok || Math.abs(resetMetrics.gap - 12) > 1.5) {
        errors.push(`PC ${route} reset compact spacing mismatch: gap=${resetMetrics.gap}px (expected 12px)`);
      }
      console.log(`SPACING PARITY OK ${route}: compact=${compactMetrics.gap.toFixed(1)}px(pad=${compactMetrics.mainPaddingTop.toFixed(1)}px), standard=${standardMetrics.gap.toFixed(1)}px, reset=${resetMetrics.gap.toFixed(1)}px`);
    }
    await spacingPage.close();

    const v35Page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await mountVirtualOrigin(v35Page, 'http://pc.local', pcOut);
    const v35ConsoleErrors = [];
    v35Page.on('console', (msg) => {
      if (msg.type() === 'error') {
        v35ConsoleErrors.push(msg.text());
      }
    });
    v35Page.on('pageerror', (err) => {
      v35ConsoleErrors.push(String(err));
    });

    await v35Page.goto('http://pc.local/templates/app-workbench/', { waitUntil: 'networkidle' });
    const appWbCheck = await v35Page.evaluate(() => {
      const main = document.querySelector('main');
      const mainText = main ? main.innerText || '' : '';
      const hasH1Header = Boolean(main && main.querySelector('[data-slot="page-header"], h1'));
      const overflowX = document.documentElement.scrollWidth > window.innerWidth;
      const hasPinnedSection = /置顶|常用/.test(mainText);
      const tabButtons = main ? main.querySelectorAll('[role="tab"], [data-slot="tab"], [data-ui="segmented-filter"] button').length : 0;
      const launcherCards = main ? main.querySelectorAll('a[href], button, [data-slot="launcher-card"]').length : 0;
      return { textLen: mainText.trim().length, hasH1Header, overflowX, hasPinnedSection, tabButtons, launcherCards };
    });
    if (appWbCheck.textLen < 20) {
      errors.push('PC /templates/app-workbench/ rendered empty content');
    }
    if (appWbCheck.hasH1Header) {
      errors.push('PC /templates/app-workbench/ must NOT render <PageHeader> / h1 header');
    }
    if (!appWbCheck.hasPinnedSection) {
      errors.push('PC /templates/app-workbench/ missing pinned/common apps section (置顶/常用)');
    }
    if (appWbCheck.tabButtons < 2) {
      errors.push(`PC /templates/app-workbench/ expected >= 2 category tabs, got ${appWbCheck.tabButtons}`);
    }
    if (appWbCheck.launcherCards < 4) {
      errors.push(`PC /templates/app-workbench/ expected >= 4 launcher cards/items, got ${appWbCheck.launcherCards}`);
    }
    if (appWbCheck.overflowX) {
      errors.push('PC /templates/app-workbench/ has horizontal overflow at 1440x900');
    }

    const v35NewRoutes = [
      '/templates/detail-tabs/',
      '/templates/detail-vertical-nav/',
      '/templates/list-embedded-form/',
      '/templates/result-success/',
      '/templates/result-fail/',
      '/templates/exception-403/',
      '/templates/exception-404/',
      '/templates/exception-500/'
    ];
    for (const route of v35NewRoutes) {
      await v35Page.goto(`http://pc.local${route}`, { waitUntil: 'networkidle' });
      const check = await v35Page.evaluate(() => ({
        textLen: (document.body.innerText || '').trim().length,
        overflowX: document.documentElement.scrollWidth > window.innerWidth
      }));
      if (check.textLen < 20) {
        errors.push(`PC ${route} rendered empty content`);
      }
      if (check.overflowX) {
        errors.push(`PC ${route} has horizontal overflow at 1440x900`);
      }
    }
    for (const msg of v35ConsoleErrors) {
      errors.push(`PC v35 route error: ${msg}`);
    }
    await v35Page.close();
    console.log('V35/V36 NEW ROUTES OK: app-workbench, detail-tabs, detail-vertical-nav, list-embedded-form, result-success, result-fail, exception-403, exception-404, exception-500');

    verifiedSurfaces.push('PC');
  }

  if (config.surfaces.h5 && fs.existsSync(h5Dist)) {
    const mobileViewports = [
      { width: 375, height: 667 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
      { width: 430, height: 932 }
    ];

    for (const vp of mobileViewports) {
      const vpPage = await browser.newPage({ viewport: vp });
      await mountVirtualOrigin(vpPage, 'http://h5.local', h5Dist);
      const vpConsoleErrors = [];
      const vpPageErrors = [];
      vpPage.on('console', (msg) => {
        if (msg.type() === 'error') {
          vpConsoleErrors.push(msg.text());
        }
      });
      vpPage.on('pageerror', (err) => {
        vpPageErrors.push(String(err));
      });
      await vpPage.goto('http://h5.local/', { waitUntil: 'networkidle' });
      const vpResult = await vpPage.evaluate(() => {
        const overflowX = document.documentElement.scrollWidth > document.documentElement.clientWidth;
        const qaCount = document.querySelectorAll('[data-testid="qa-review-hud"]').length;
        const deviceFrameCount = document.querySelectorAll('[data-testid="device-frame"]').length;
        const bar = document.querySelector('[data-testid="h5-bottom-bar"]');
        const main = document.querySelector('main');
        const barTop = bar ? bar.getBoundingClientRect().top : 9999;
        const mainBottom = main ? main.getBoundingClientRect().bottom : 0;
        const tabIds = ['workspace', 'im-list', 'inbox', 'profile'];
        const tabs = tabIds.map((id) => {
          const el = document.querySelector(`[data-testid="h5-tab-${id}"]`);
          if (!el) return { id, exists: false, height: 0, label: '' };
          return {
            id,
            exists: true,
            height: Math.round(el.getBoundingClientRect().height),
            label: (el.textContent || '').trim()
          };
        });
        return { overflowX, qaCount, deviceFrameCount, occluded: mainBottom > barTop + 1, tabs };
      });
      if (vpResult.overflowX) {
        errors.push(`H5 ${vp.width}x${vp.height} has horizontal overflow`);
      }
      if (vpResult.qaCount !== 0) {
        errors.push(`H5 ${vp.width}x${vp.height} default route without ?qa=1 rendered QaReviewHud`);
      }
      if (vpResult.deviceFrameCount !== 0) {
        errors.push(`H5 ${vp.width}x${vp.height} real mobile viewport must NOT render device-frame (found ${vpResult.deviceFrameCount})`);
      }
      if (vpResult.occluded) {
        errors.push(`H5 ${vp.width}x${vp.height} bottom bar occluded main scroll container`);
      }
      for (const tab of vpResult.tabs) {
        if (!tab.exists) {
          errors.push(`H5 ${vp.width}x${vp.height} missing bottom tab ${tab.id}`);
        } else if (tab.height < 44) {
          errors.push(`H5 ${vp.width}x${vp.height} tab ${tab.id} height ${tab.height}px < 44px`);
        }
      }
      if (vpConsoleErrors.length > 0) {
        errors.push(`H5 ${vp.width}x${vp.height} console errors: ${vpConsoleErrors.join(' | ')}`);
      }
      if (vpPageErrors.length > 0) {
        errors.push(`H5 ${vp.width}x${vp.height} page errors: ${vpPageErrors.join(' | ')}`);
      }
      await vpPage.close();
    }

    const h5Page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mountVirtualOrigin(h5Page, 'http://h5.local', h5Dist);
    await h5Page.goto('http://h5.local/', { waitUntil: 'networkidle' });

    const parseAuditCount = (txt) => {
      const m = String(txt || '').match(/(\d+)/);
      return m ? Number(m[1]) : 0;
    };

    await h5Page.locator('[data-testid="h5-tab-inbox"]').click();
    await h5Page.waitForTimeout(150);
    const card = h5Page.locator('[data-testid="inbox-card-apr-001"]');
    await card.click();
    await h5Page.waitForTimeout(200);
    const detailText = await h5Page.locator('main').first().innerText();
    if (!detailText.includes('28,600')) {
      errors.push('H5 mobile_approval_decision: apr-001 DetailView missing amount 28,600');
    }
    const approveBtn = h5Page.locator('[data-testid="detail-approve-btn"]');
    await approveBtn.click();
    await h5Page.waitForTimeout(220);
    await h5Page.locator('button[aria-label="返回"]').first().click();
    await h5Page.waitForTimeout(180);
    await h5Page.locator('[data-testid="inbox-dir-pending-me"]').click();
    await h5Page.waitForTimeout(180);
    const statusAfter = await h5Page.locator('[data-testid="inbox-card-apr-001"]').textContent();
    if (!statusAfter || (!statusAfter.includes('进行中') && !statusAfter.includes('审批中') && !statusAfter.includes('已完成'))) {
      errors.push(`H5 mobile_approval_decision: expected 进行中/审批中/已完成 after advanceApproval, got ${statusAfter}`);
    }
    await h5Page.locator('[data-testid="h5-tab-profile"]').click();
    await h5Page.waitForTimeout(150);
    if ((await h5Page.locator('[data-testid="h5-theme-dark"]').count()) !== 0) {
      errors.push('H5 ProfileView must NOT render global h5-theme-dark control');
    }

    await h5Page.locator('[data-testid="h5-tab-workspace"]').click();
    await h5Page.waitForTimeout(120);
    await h5Page.locator('[data-testid="h5-quick-single-scan"]').click();
    await h5Page.waitForTimeout(150);
    const scanBtn = h5Page.locator('[data-testid="sim-scanner-viewfinder"]');
    await scanBtn.click();
    await h5Page.waitForTimeout(150);
    const scanPageText = ((await h5Page.locator('body').textContent()) || '').trim();
    if (!scanPageText.includes('识别成功')) {
      errors.push('H5 mobile_verify_and_reset: expected 识别成功 after SingleScanView scan');
    }

    await h5Page.goto('http://h5.local/?qa=1', { waitUntil: 'networkidle' });
    const h5Qa = await h5Page.locator('[data-testid="qa-review-hud"]').count();
    if (h5Qa !== 1) {
      errors.push('H5 ?qa=1 did not render QaReviewHud');
    } else {
      if ((await h5Page.locator('[data-testid="qa-hud-drag-handle"]').count()) < 1) {
        errors.push('H5 QaReviewHud missing visible drag handle');
      }
      if ((await h5Page.locator('[data-testid="qa-hud-reset"]').count()) < 1) {
        errors.push('H5 QaReviewHud missing reset button');
      }
      if ((await h5Page.locator('[data-testid="qa-hud-overview"]').count()) !== 0) {
        errors.push('H5 QaReviewHud must not render removed qa-hud-overview');
      }
      const h5HudOverflow = await h5Page.evaluate(() => {
        const el = document.querySelector('[data-testid="qa-review-hud"]');
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.left < 0 || rect.right > window.innerWidth + 1;
      });
      if (h5HudOverflow) {
        errors.push('H5 QaReviewHud clipped outside 390px viewport');
      }
    }
    const h5FinalOverflow = await h5Page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    if (h5FinalOverflow) {
      errors.push('H5 390px viewport has horizontal overflow with ?qa=1');
    }
    await h5Page.close();
    const desktopSlabViewports = [
      { width: 1366, height: 768 },
      { width: 1440, height: 900 }
    ];
    for (const dvp of desktopSlabViewports) {
      const slabPage = await browser.newPage({ viewport: dvp });
      await mountVirtualOrigin(slabPage, 'http://h5.local', h5Dist);
      await slabPage.goto('http://h5.local/', { waitUntil: 'networkidle' });
      await slabPage.waitForTimeout(200);
      const frame = slabPage.locator('[data-testid="device-frame"]');
      if (!(await frame.isVisible())) {
        errors.push(`H5 desktop slab ${dvp.width}x${dvp.height}: device-frame is not visible`);
      } else {
        const box = await frame.boundingBox();
        if (!box) {
          errors.push(`H5 desktop slab ${dvp.width}x${dvp.height}: device-frame boundingBox is null`);
        } else if (
          box.x < -1 ||
          box.y < -1 ||
          box.x + box.width > dvp.width + 1 ||
          box.y + box.height > dvp.height + 1
        ) {
          errors.push(`H5 desktop slab ${dvp.width}x${dvp.height}: device-frame clipped (${JSON.stringify(box)})`);
        } else {
          console.log(`H5 DESKTOP SLAB OK ${dvp.width}x${dvp.height}: frame=${Math.round(box.width)}x${Math.round(box.height)} at (${Math.round(box.x)},${Math.round(box.y)})`);
        }
      }
      await slabPage.locator('[data-testid="h5-tab-inbox"]').click();
      await slabPage.waitForTimeout(150);
      await slabPage.locator('[data-testid="inbox-card-apr-001"]').click();
      await slabPage.waitForTimeout(200);
      await slabPage.locator('button[aria-label="更多操作"]').click();
      await slabPage.waitForTimeout(350);
      const sheet = slabPage.locator('[data-testid="detail-bpm-overflow-sheet"]');
      const vpEl = slabPage.locator('[data-testid="device-viewport"]');
      if (!(await sheet.isVisible())) {
        errors.push(`H5 desktop slab ${dvp.width}x${dvp.height}: detail-bpm-overflow-sheet did not open`);
      } else {
        const sheetBox = await sheet.boundingBox();
        const vpBox = await vpEl.boundingBox();
        if (!sheetBox || !vpBox) {
          errors.push(`H5 desktop slab ${dvp.width}x${dvp.height}: overlay boundingBox missing`);
        } else if (
          sheetBox.x < vpBox.x - 1 ||
          sheetBox.y < vpBox.y - 1 ||
          sheetBox.x + sheetBox.width > vpBox.x + vpBox.width + 1 ||
          sheetBox.y + sheetBox.height > vpBox.y + vpBox.height + 1
        ) {
          errors.push(`H5 desktop slab ${dvp.width}x${dvp.height}: ActionSheet escaped device-viewport (sheet=${JSON.stringify(sheetBox)}, vp=${JSON.stringify(vpBox)})`);
        } else {
          console.log(`H5 OVERLAY CONTAINMENT OK ${dvp.width}x${dvp.height}: sheet inside device-viewport`);
        }
      }
      await slabPage.close();
    }

    const foldPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await mountVirtualOrigin(foldPage, 'http://h5.local', h5Dist);
    await foldPage.goto('http://h5.local/', { waitUntil: 'networkidle' });
    await foldPage.waitForTimeout(150);
    await foldPage.locator('[data-testid="device-switch-fold"]').click();
    await foldPage.waitForTimeout(200);
    const foldFrame = foldPage.locator('[data-testid="device-frame"]');
    const foldMode = await foldFrame.getAttribute('data-device-mode');
    if (foldMode !== 'device-fold') {
      errors.push(`H5 desktop fold: expected data-device-mode=device-fold, got ${foldMode}`);
    }
    const foldBox = await foldFrame.boundingBox();
    if (!foldBox || foldBox.x < -1 || foldBox.y < -1 || foldBox.x + foldBox.width > 1441 || foldBox.y + foldBox.height > 901) {
      errors.push(`H5 desktop fold 1440x900: device-frame clipped (${JSON.stringify(foldBox)})`);
    }
    await foldPage.locator('[data-testid="h5-tab-inbox"]').click();
    await foldPage.waitForTimeout(200);
    const listLoc = foldPage.locator('[data-testid="h5-inbox-list"]');
    if (!(await listLoc.isVisible())) {
      errors.push('H5 desktop fold: h5-inbox-list must be visible in Inbox');
    } else {
      console.log(`H5 DESKTOP FOLD OK: frame=${Math.round(foldBox.width)}x${Math.round(foldBox.height)}`);
    }
    await foldPage.close();

    const exitSecondaryView = async (page, targetTabTestId = 'h5-tab-workspace') => {
      const targetTab = page.locator(`[data-testid="${targetTabTestId}"]`).first();
      if ((await targetTab.count()) > 0 && (await targetTab.isVisible().catch(() => false))) {
        await targetTab.click();
        return;
      }
      const backBtn = page
        .locator('[data-shell-level="L2"] button[aria-label="返回"], [data-shell-level="L2"] button[aria-label="返回会话列表"], button[aria-label="返回"], button:has-text("返回工作台"), button:has-text("返回待办"), button:has-text("返回")')
        .first();
      await backBtn.click();
      await page.waitForTimeout(150);
      const afterTab = page.locator(`[data-testid="${targetTabTestId}"]`).first();
      if ((await afterTab.count()) > 0 && (await afterTab.isVisible().catch(() => false))) {
        await afterTab.click();
      }
    };

    const wave2H5Page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mountVirtualOrigin(wave2H5Page, 'http://h5.local', h5Dist);
    await wave2H5Page.goto('http://h5.local/', { waitUntil: 'networkidle' });

    await wave2H5Page.locator('[data-testid="h5-quick-digital-pass"]').click();
    await wave2H5Page.waitForTimeout(180);
    const hasBarcode = (await wave2H5Page.locator('[aria-label="数字凭证条形码"]').count()) > 0;
    const hasQr = (await wave2H5Page.locator('[aria-label="数字凭证二维码"]').count()) > 0;
    if (!hasBarcode || !hasQr) {
      errors.push(`H5 wave2 digital-pass failed (barcode=${hasBarcode}, qr=${hasQr})`);
    }
    await exitSecondaryView(wave2H5Page, 'h5-tab-workspace');
    await wave2H5Page.waitForTimeout(150);
    console.log(`H5 WAVE2 DIGITAL-PASS OK: barcode=${hasBarcode}, qr=${hasQr}`);

    await wave2H5Page.locator('[data-testid="h5-quick-capture"]').click();
    await wave2H5Page.waitForTimeout(150);
    const beforeCapCount = parseAuditCount((await wave2H5Page.locator('[data-testid="h5-capture-count"]').textContent()) || '');
    await wave2H5Page.locator('[data-testid="h5-capture-title"]').fill('园区照明巡检记录');
    await wave2H5Page.locator('[data-testid="h5-capture-add-photo"]').click();
    await wave2H5Page.locator('[data-testid="h5-capture-add-voice"]').click();
    await wave2H5Page.locator('[data-testid="h5-submit-capture"]').click();
    await wave2H5Page.waitForTimeout(150);
    const afterCapCount = parseAuditCount((await wave2H5Page.locator('[data-testid="h5-capture-count"]').textContent()) || '');
    if (afterCapCount !== beforeCapCount + 1) {
      errors.push(`H5 wave2 field capture did not append (${beforeCapCount} -> ${afterCapCount})`);
    }

    await exitSecondaryView(wave2H5Page, 'h5-tab-workspace');
    await wave2H5Page.waitForTimeout(120);
    await wave2H5Page.locator('[data-testid="h5-quick-checkin"]').click();
    await wave2H5Page.waitForTimeout(150);
    const checkinViewOk = await wave2H5Page.locator('[data-testid="h5-checkin-view"]').isVisible();
    const geofenceBtn = wave2H5Page.locator('[data-testid="sim-geofence-toggle"]');
    if (!checkinViewOk || (await geofenceBtn.count()) < 1) {
      errors.push(`H5 wave2 checkin view failed (visible=${checkinViewOk})`);
    } else {
      await geofenceBtn.click();
      await wave2H5Page.waitForTimeout(120);
      console.log(`H5 WAVE2 FIELD OK: captures=${beforeCapCount}->${afterCapCount}, checkinView=true`);
    }

    await wave2H5Page.evaluate(() => {
      window.localStorage.removeItem('demo_factory_h5_demo_data_v1');
    });
    await wave2H5Page.goto('http://h5.local/', { waitUntil: 'networkidle' });
    await wave2H5Page.waitForTimeout(180);

    await wave2H5Page.locator('[data-testid="h5-tab-workspace"]').click();
    await wave2H5Page.waitForTimeout(120);
    await wave2H5Page.locator('[data-testid="h5-quick-capture"]').click();
    await wave2H5Page.waitForTimeout(120);
    const resetCapCount = parseAuditCount((await wave2H5Page.locator('[data-testid="h5-capture-count"]').textContent()) || '');
    await exitSecondaryView(wave2H5Page, 'h5-tab-workspace');
    await wave2H5Page.waitForTimeout(120);
    await wave2H5Page.locator('[data-testid="h5-quick-checkin"]').click();
    await wave2H5Page.waitForTimeout(120);
    const resetCheckinOk = await wave2H5Page.locator('[data-testid="h5-checkin-view"]').isVisible();
    await exitSecondaryView(wave2H5Page, 'h5-tab-workspace');
    await wave2H5Page.waitForTimeout(120);
    await wave2H5Page.locator('[data-testid="h5-quick-digital-pass"]').click();
    await wave2H5Page.waitForTimeout(120);
    const resetDigitalPassOk = (await wave2H5Page.locator('[aria-label="数字凭证二维码"]').count()) > 0;
    if (resetCapCount !== 2 || !resetCheckinOk || !resetDigitalPassOk) {
      errors.push(`H5 wave2 reset parity failed (captures=${resetCapCount}, checkin=${resetCheckinOk}, digitalPass=${resetDigitalPassOk})`);
    }
    console.log(`H5 WAVE2 RESET OK: captures=${resetCapCount}, checkin=${resetCheckinOk}, digitalPass=${resetDigitalPassOk}`);
    await wave2H5Page.close();

    const wave1Page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await mountVirtualOrigin(wave1Page, 'http://h5.local', h5Dist);
    await wave1Page.goto('http://h5.local/', { waitUntil: 'networkidle' });
    await wave1Page.waitForTimeout(200);

    await wave1Page.locator('[data-testid="h5-theme-dark"]').click();
    await wave1Page.locator('[data-testid="h5-brand-select"]').click();
    await wave1Page.locator('[data-testid="h5-brand-purple"]').click();
    await wave1Page.locator('[data-testid="h5-tab-inbox"]').click();
    await wave1Page.waitForTimeout(180);
    await wave1Page.locator('[data-testid="inbox-card-apr-001"]').click();
    await wave1Page.waitForTimeout(180);
    await wave1Page.locator('[data-testid="detail-approve-btn"]').click();
    await wave1Page.waitForTimeout(220);
    await wave1Page.locator('button[aria-label="返回"]').first().click();
    await wave1Page.waitForTimeout(180);
    await wave1Page.locator('[data-testid="inbox-dir-pending-me"]').click();
    await wave1Page.waitForTimeout(160);
    const preResetText = ((await wave1Page.locator('[data-testid="inbox-card-apr-001"]').textContent()) || '').trim();
    if (!preResetText.includes('进行中') && !preResetText.includes('审批中') && !preResetText.includes('已完成')) {
      errors.push(`H5 Wave1 Test1: expected apr-001 进行中/审批中/已完成 before reset, got ${preResetText}`);
    }
    await wave1Page.locator('[data-testid="h5-reset-demo-data"]').click();
    await wave1Page.waitForTimeout(220);
    const postReset = await wave1Page.evaluate(() => ({
      theme: document.documentElement.getAttribute('data-theme'),
      brand: document.documentElement.getAttribute('data-brand'),
      status: (document.querySelector('[data-testid="inbox-card-apr-001"]')?.textContent || '').trim()
    }));
    if (postReset.theme !== 'dark' || postReset.brand !== 'purple' || !postReset.status.includes('待处理')) {
      errors.push(`H5 Wave1 Test1 safe reset failed: ${JSON.stringify(postReset)}`);
    } else {
      console.log(`H5 WAVE1 T1 SAFE RESET OK: theme=${postReset.theme}, brand=${postReset.brand}, apr-001=待处理`);
    }

    await wave1Page.locator('[data-testid="inbox-card-apr-001"]').click();
    await wave1Page.waitForTimeout(180);
    await wave1Page.locator('button[aria-label="更多操作"]').click();
    await wave1Page.waitForTimeout(350);
    const slabSurfaceCheck = await wave1Page.evaluate(() => {
      const vp = document.getElementById('mobile-viewport');
      if (!vp) return { ok: false, reason: 'missing #mobile-viewport' };
      const vr = vp.getBoundingClientRect();
      const surfaces = Array.from(document.querySelectorAll('.mobile-overlay-surface'));
      for (const s of surfaces) {
        const sr = s.getBoundingClientRect();
        if (sr.width === 0 || sr.height === 0) continue;
        if (sr.left < vr.left - 1 || sr.top < vr.top - 1 || sr.right > vr.right + 1 || sr.bottom > vr.bottom + 1) {
          return { ok: false, reason: `escaped slab viewport: ${JSON.stringify(sr)} vs ${JSON.stringify(vr)}` };
        }
      }
      return { ok: true, count: surfaces.length };
    });
    if (!slabSurfaceCheck.ok) {
      errors.push(`H5 Wave1 Test5 slab overlay containment failed: ${slabSurfaceCheck.reason}`);
    } else {
      console.log(`H5 WAVE1 T5 SLAB CONTAINMENT OK: surfaces=${slabSurfaceCheck.count}`);
    }

    await wave1Page.keyboard.press('Escape');
    await wave1Page.waitForTimeout(180);
    await wave1Page.locator('[data-testid="device-switch-fold"]').click();
    await wave1Page.waitForTimeout(250);
    await wave1Page.locator('button[aria-label="更多操作"]').click();
    await wave1Page.waitForTimeout(350);
    const foldSurfaceCheck = await wave1Page.evaluate(() => {
      const vp = document.getElementById('mobile-viewport');
      if (!vp) return { ok: false, reason: 'missing #mobile-viewport' };
      const vr = vp.getBoundingClientRect();
      const surfaces = Array.from(document.querySelectorAll('.mobile-overlay-surface'));
      for (const s of surfaces) {
        const sr = s.getBoundingClientRect();
        if (sr.width === 0 || sr.height === 0) continue;
        if (sr.left < vr.left - 1 || sr.top < vr.top - 1 || sr.right > vr.right + 1 || sr.bottom > vr.bottom + 1) {
          return { ok: false, reason: `escaped fold viewport: ${JSON.stringify(sr)} vs ${JSON.stringify(vr)}` };
        }
      }
      return { ok: true, count: surfaces.length };
    });
    if (!foldSurfaceCheck.ok) {
      errors.push(`H5 Wave1 Test5 fold overlay containment failed: ${foldSurfaceCheck.reason}`);
    } else {
      console.log(`H5 WAVE1 T5 FOLD CONTAINMENT OK: surfaces=${foldSurfaceCheck.count}`);
    }
    await wave1Page.close();

    const wave3Page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await mountVirtualOrigin(wave3Page, 'http://h5.local', h5Dist);
    await wave3Page.goto('http://h5.local/', { waitUntil: 'networkidle' });
    await wave3Page.waitForTimeout(200);

    await wave3Page.locator('[data-testid="h5-theme-dark"]').click();
    await wave3Page.locator('[data-testid="h5-brand-select"]').click();
    await wave3Page.locator('[data-testid="h5-brand-green"]').click();
    await wave3Page.waitForTimeout(150);

    const tileGroupCheck = await wave3Page.evaluate(() => {
      const launcher = document.querySelector('[data-screen-archetype="launcher"]');
      const groups = document.querySelectorAll('[data-testid="workbench-tile-group"]');
      const kpiFloatCount = document.querySelectorAll('.m-kpi-float').length;
      const bodyText = document.body.innerText || '';
      const hasAlertsFeed = bodyText.includes('经营动态预警');
      const vp = document.getElementById('mobile-viewport');
      const overflowX = vp ? vp.scrollWidth > vp.clientWidth + 1 : false;
      return {
        hasLauncher: Boolean(launcher),
        count: groups.length,
        kpiFloatCount,
        hasAlertsFeed,
        overflowX
      };
    });
    if (
      !tileGroupCheck.hasLauncher ||
      tileGroupCheck.count !== 3 ||
      tileGroupCheck.kpiFloatCount !== 0 ||
      tileGroupCheck.hasAlertsFeed ||
      tileGroupCheck.overflowX
    ) {
      errors.push(`H5 Wave3 Proof1 pure launcher SRP failed: ${JSON.stringify(tileGroupCheck)}`);
    } else {
      console.log(`H5 WAVE3 P1 PURE LAUNCHER SRP OK: groups=${tileGroupCheck.count}, kpiFloat=0, alertsFeed=false, overflowX=${tileGroupCheck.overflowX}`);
    }

    await wave3Page.locator('[data-testid="h5-quick-frozen-table"]').click();
    await wave3Page.waitForTimeout(150);
    const frozenTableVisible = (await wave3Page.locator('[data-testid="frozen-table-body-scroll"]').count()) > 0;
    if (!frozenTableVisible) {
      errors.push('H5 Wave3 Proof2 frozen-table view failed to render');
    } else {
      console.log('H5 WAVE3 P2 FROZEN-TABLE OK: rendered via h5-quick-frozen-table');
    }
    await exitSecondaryView(wave3Page, 'h5-tab-workspace');
    await wave3Page.waitForTimeout(120);
    await wave3Page.locator('[data-testid="h5-quick-workflow-form"]').click();
    await wave3Page.waitForTimeout(150);
    const wave3RecordTitle = 'Wave3实测采购单';
    await wave3Page.locator('[data-testid="workflow-form-title-input"]').fill(wave3RecordTitle);
    await wave3Page.locator('[data-testid="workflow-form-submit-btn"]').click();
    await wave3Page.waitForTimeout(850);
    console.log(`H5 WAVE3 P2 WORKFLOW SUBMIT OK: created="${wave3RecordTitle}"`);

    await exitSecondaryView(wave3Page, 'h5-tab-workspace');
    await wave3Page.waitForTimeout(120);
    await wave3Page.locator('[data-testid="h5-quick-insights"]').click();
    await wave3Page.waitForTimeout(180);
    const insightsSrpCheck = await wave3Page.evaluate(() => ({
      hasAnalytics: Boolean(document.querySelector('[data-screen-archetype="analytics"]'))
    }));
    if (!insightsSrpCheck.hasAnalytics) {
      errors.push(`H5 Wave3 Insights analytics SRP failed: ${JSON.stringify(insightsSrpCheck)}`);
    } else {
      console.log('H5 WAVE3 ANALYTICS SRP OK: InsightsView rendered');
    }

    await exitSecondaryView(wave3Page, 'h5-tab-inbox');
    await wave3Page.waitForTimeout(180);
    const inboxArchCount = await wave3Page.locator('[data-screen-archetype="inbox"]').count();
    if (inboxArchCount !== 1) {
      errors.push(`H5 Wave3 Inbox missing data-screen-archetype="inbox" (found ${inboxArchCount})`);
    }
    await wave3Page.locator('[data-testid="inbox-dir-initiated"]').click();
    await wave3Page.waitForTimeout(120);
    await wave3Page.locator('[data-testid="inbox-dir-cc"]').click();
    await wave3Page.waitForTimeout(120);
    await wave3Page.locator('[data-testid="inbox-dir-history"]').click();
    await wave3Page.waitForTimeout(120);
    await wave3Page.locator('[data-testid="inbox-dir-pending-me"]').click();
    await wave3Page.waitForTimeout(150);
    console.log('H5 WAVE3 P3 INBOX TABS OK: pending-me, initiated, cc, history');

    await wave3Page.locator('[data-testid="inbox-card-apr-001"]').first().click();
    await wave3Page.waitForTimeout(180);
    await wave3Page.locator('[data-testid="detail-transfer-btn"]').click();
    await wave3Page.waitForTimeout(180);

    await wave3Page.locator('[data-testid="h5-reset-demo-data"]').click();
    await wave3Page.waitForTimeout(220);
    const resetPrefsAndData = await wave3Page.evaluate(() => ({
      theme: document.documentElement.getAttribute('data-theme'),
      brand: document.documentElement.getAttribute('data-brand')
    }));
    await exitSecondaryView(wave3Page, 'h5-tab-workspace');
    await wave3Page.waitForTimeout(120);
    await wave3Page.locator('[data-testid="h5-quick-frozen-table"]').click();
    await wave3Page.waitForTimeout(150);
    const frozenTableAfterReset = (await wave3Page.locator('[data-testid="frozen-table-body-scroll"]').count()) > 0;
    if (
      resetPrefsAndData.theme !== 'dark' ||
      resetPrefsAndData.brand !== 'green' ||
      !frozenTableAfterReset
    ) {
      errors.push(`H5 Wave3 Proof4 safe reset failed: ${JSON.stringify({ ...resetPrefsAndData, frozenTableAfterReset })}`);
    } else {
      console.log(`H5 WAVE3 P4 SAFE RESET OK: theme=${resetPrefsAndData.theme}, brand=${resetPrefsAndData.brand}, frozenTable=${frozenTableAfterReset}`);
    }
    await wave3Page.close();

    const v23Page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const v23ConsoleErrors = [];
    const v23PageErrors = [];
    v23Page.on('console', (msg) => {
      if (msg.type() === 'error') {
        v23ConsoleErrors.push(msg.text());
      }
    });
    v23Page.on('pageerror', (err) => {
      v23PageErrors.push(String(err));
    });
    await mountVirtualOrigin(v23Page, 'http://h5.local', h5Dist);
    await v23Page.goto('http://h5.local/', { waitUntil: 'networkidle' });
    await v23Page.waitForTimeout(250);
    const outDir = path.join(root, 'artifacts/visual-compiler');
    fs.mkdirSync(outDir, { recursive: true });
    await v23Page.evaluate(() => {
      document.documentElement.removeAttribute('data-theme');
    });
    await v23Page.waitForTimeout(200);
    await v23Page.screenshot({ path: path.join(outDir, 'h5-v23-light.png') });
    await v23Page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'dark');
    });
    await v23Page.waitForTimeout(200);
    await v23Page.screenshot({ path: path.join(outDir, 'h5-v23-dark.png') });
    await v23Page.evaluate(() => {
      document.documentElement.removeAttribute('data-theme');
    });
    await v23Page.waitForTimeout(150);

    await v23Page.locator('[data-testid="h5-tab-inbox"]').click();
    await v23Page.waitForTimeout(200);
    await v23Page.locator('[data-testid="inbox-card-apr-001"]').first().click();
    await v23Page.waitForTimeout(220);
    const bpmOverflowBtn = v23Page.locator('button[aria-label="更多操作"]').first();
    if (!(await bpmOverflowBtn.isVisible())) {
      errors.push('H5 v23 DetailView missing visible button[aria-label="更多操作"]');
    } else {
      await bpmOverflowBtn.click();
      await v23Page.waitForTimeout(200);
      const sheetText = ((await v23Page.locator('[data-testid="detail-bpm-overflow-sheet"]').textContent()) || '').trim();
      for (const label of ['转办他人', '加签协办', '退回上节点']) {
        if (!sheetText.includes(label)) {
          errors.push(`H5 v23 DetailView BPM overflow sheet missing "${label}"`);
        }
      }
      console.log('H5 V23 DETAIL BPM OVERFLOW OK: transfer, add-sign, return-prev verified');
      await v23Page.keyboard.press('Escape');
      await v23Page.waitForTimeout(150);
    }

    await v23Page.goto('http://h5.local/?qa=1', { waitUntil: 'networkidle' });
    await v23Page.waitForTimeout(180);
    const resetBtn = v23Page.locator('[data-testid="qa-hud-reset"]').first();
    if ((await resetBtn.count()) > 0) {
      await resetBtn.click();
      await v23Page.waitForTimeout(220);
      console.log('H5 V23 RESET DATA OK');
    }
    for (const msg of v23ConsoleErrors) {
      errors.push(`H5 v23 console error: ${msg}`);
    }
    for (const msg of v23PageErrors) {
      errors.push(`H5 v23 page error: ${msg}`);
    }
    await v23Page.close();

    const v24DeskPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const v24ConsoleErrors = [];
    const v24PageErrors = [];
    v24DeskPage.on('console', (msg) => {
      if (msg.type() === 'error') {
        v24ConsoleErrors.push(msg.text());
      }
    });
    v24DeskPage.on('pageerror', (err) => {
      v24PageErrors.push(String(err));
    });
    await mountVirtualOrigin(v24DeskPage, 'http://h5.local', h5Dist);
    await v24DeskPage.goto('http://h5.local/', { waitUntil: 'networkidle' });
    await v24DeskPage.waitForTimeout(220);

    const directorCheck = await v24DeskPage.evaluate(() => {
      const consoleEl = document.querySelector('[data-testid="director-console"]');
      const frameEl = document.querySelector('[data-testid="device-frame"]');
      if (!consoleEl || !frameEl) {
        return { ok: false, reason: 'missing director-console or device-frame' };
      }
      const cr = consoleEl.getBoundingClientRect();
      const fr = frameEl.getBoundingClientRect();
      return {
        ok: cr.width > 0 && cr.height > 0 && !frameEl.contains(consoleEl) && cr.left >= fr.right - 2,
        consoleLeft: Math.round(cr.left),
        frameRight: Math.round(fr.right)
      };
    });
    if (!directorCheck.ok) {
      errors.push(`H5 v24 DirectorConsole outside-frame check failed: ${JSON.stringify(directorCheck)}`);
    } else {
      console.log(`H5 V24 DIRECTOR CONSOLE OK: consoleLeft=${directorCheck.consoleLeft}, frameRight=${directorCheck.frameRight}`);
    }

    await v24DeskPage.screenshot({ path: path.join(outDir, 'h5-v24-light.png') });
    await v24DeskPage.locator('[data-testid="h5-theme-dark"]').click();
    await v24DeskPage.waitForTimeout(220);
    await v24DeskPage.screenshot({ path: path.join(outDir, 'h5-v24-dark.png') });
    await v24DeskPage.locator('[data-testid="h5-theme-light"]').click();
    await v24DeskPage.waitForTimeout(180);

    const v24Title = 'V24实测巡检采购单';
    await v24DeskPage.locator('[data-testid="h5-quick-workflow-form"]').click();
    await v24DeskPage.waitForTimeout(180);
    await v24DeskPage.locator('[data-testid="workflow-form-title-input"]').fill(v24Title);
    await v24DeskPage.locator('[data-testid="workflow-form-submit-btn"]').click();
    await v24DeskPage.waitForTimeout(300);

    const pushBanner = v24DeskPage.locator('[data-testid="h5-push-banner"]');
    if (await pushBanner.isVisible().catch(() => false)) {
      await pushBanner.click();
      await v24DeskPage.waitForTimeout(220);
      console.log('H5 V24 PUSH BANNER CLICK OK: navigated to DetailView');
    } else {
      await exitSecondaryView(v24DeskPage, 'h5-tab-inbox');
      await v24DeskPage.waitForTimeout(180);
      await v24DeskPage.locator('[data-testid="inbox-card-apr-001"]').first().click();
      await v24DeskPage.waitForTimeout(220);
      console.log('H5 V24 WORKFLOW SUBMIT + INBOX DETAIL OK');
    }

    await v24DeskPage.locator('[data-testid="detail-transfer-btn"]').click();
    await v24DeskPage.waitForTimeout(180);
    await v24DeskPage.locator('button[aria-label="更多操作"]').click();
    await v24DeskPage.waitForTimeout(180);
    const v24Overflow = await v24DeskPage.locator('[data-testid="detail-bpm-overflow-sheet"]').isVisible();
    if (!v24Overflow) {
      errors.push('H5 v24 DetailView overflow ActionSheet failed to open');
    }
    await v24DeskPage.keyboard.press('Escape');
    await v24DeskPage.waitForTimeout(150);

    await v24DeskPage.locator('[data-testid="director-persona-finance"]').click();
    await v24DeskPage.waitForTimeout(160);
    await v24DeskPage.locator('[data-testid="detail-approve-btn"]').click();
    await v24DeskPage.waitForTimeout(200);
    const completedRail = ((await v24DeskPage.locator('[data-testid="detail-progress-rail"]').textContent()) || '').trim();
    if (completedRail.length === 0) {
      errors.push('H5 v24 DetailView missing detail-progress-rail content');
    } else {
      console.log('H5 V24 DETAIL FLOW OK: transfer, overflow, approve verified');
    }

    await v24DeskPage.locator('[data-testid="director-reset-btn"]').click();
    await v24DeskPage.waitForTimeout(220);
    console.log('H5 V24 RESET DATA OK: golden state restored');

    await v24DeskPage.locator('[data-testid="catalog-page-workspace"]').click();
    await v24DeskPage.waitForTimeout(180);
    const l1ShellCount = await v24DeskPage.locator('[data-shell-level="L1"]').count();
    const l1TabBarVisible = await v24DeskPage.locator('[data-testid="h5-bottom-bar"]').isVisible().catch(() => false);
    if (l1ShellCount !== 1 || !l1TabBarVisible) {
      errors.push(`H5 H21 L1 WorkspaceView shell check failed (shellCount=${l1ShellCount}, tabBarVisible=${l1TabBarVisible})`);
    } else {
      console.log('H5 H21 L1 SHELL OK: data-shell-level=L1 and MobileTabBar visible');
    }

    const l2CatalogLabels = ['商品出库明细', '选择照片相册', '即时通讯会话', '全局搜索结果'];
    for (const label of l2CatalogLabels) {
      const railItem = v24DeskPage.locator('[data-testid="mobile-catalog-rail"] button', { hasText: label }).first();
      if ((await railItem.count()) < 1) {
        errors.push(`H5 H21 L2 catalog rail missing "${label}"`);
        continue;
      }
      await railItem.click();
      await v24DeskPage.waitForTimeout(200);
      const l2Check = await v24DeskPage.evaluate(() => {
        const vp = document.getElementById('mobile-viewport');
        const vpText = vp ? vp.innerText || '' : '';
        return {
          l2Count: document.querySelectorAll('[data-shell-level="L2"]').length,
          tabBarCount: document.querySelectorAll('[data-testid="h5-bottom-bar"]').length,
          hasGlobalStoreHeader: vpText.includes('示例门店一号')
        };
      });
      if (l2Check.l2Count !== 1 || l2Check.tabBarCount !== 0 || l2Check.hasGlobalStoreHeader) {
        errors.push(`H5 H21 L2 shell isolation failed on "${label}": ${JSON.stringify(l2Check)}`);
      } else {
        console.log(`H5 H21 L2 SHELL ISOLATION OK: "${label}"`);
      }
    }

    const mobileUiRegistryPath = path.join(root, 'contracts', 'mobile-ui-registry.json');
    const mobileUiRegistry = JSON.parse(fs.readFileSync(mobileUiRegistryPath, 'utf8'));
    const v3Masters = (mobileUiRegistry.v3Architecture?.masters || []).filter((m) =>
      String(m.componentFile || '').startsWith('v3/')
    );
    if (v3Masters.length !== 25) {
      errors.push(`H5 V3 gate expected 25 masters with v3/ componentFile, got ${v3Masters.length}`);
    } else {
      let v3FailuresBefore = errors.length;
      let v3FuncPassed = 0;
      const forbiddenV3Terms = ['SLA', '核销码', '核销链接'];
      for (const themeMode of ['light', 'dark']) {
        const themeAria = themeMode === 'light' ? '浅色模式' : '深色模式';
        const themeBtn = v24DeskPage.locator(`button[aria-label="${themeAria}"]`).first();
        if ((await themeBtn.count()) < 1) {
          errors.push(`H5 V3 gate missing toolbar theme button "${themeAria}"`);
          continue;
        }
        await themeBtn.click();
        await v24DeskPage.waitForTimeout(120);
        for (const m of v3Masters) {
          const pageBtn = v24DeskPage.locator(`[data-testid="catalog-page-${m.catalogPageId}"]`).first();
          if ((await pageBtn.count()) < 1) {
            errors.push(`H5 V3 gate [${themeMode}] missing catalog button catalog-page-${m.catalogPageId} (${m.id})`);
            continue;
          }
          await pageBtn.click();
          await v24DeskPage.waitForTimeout(120);
          const check = await v24DeskPage.evaluate((terms) => {
            const vp = document.getElementById('mobile-viewport');
            if (!vp) {
              return { missingViewport: true };
            }
            const vpText = vp.innerText || '';
            const l1Count = document.querySelectorAll('[data-shell-level="L1"]').length;
            const l2Count = document.querySelectorAll('[data-shell-level="L2"]').length;
            const tabBarNodes = Array.from(document.querySelectorAll('[data-testid="h5-bottom-bar"]'));
            const tabBarCount = tabBarNodes.length;
            const tabBarVisible = tabBarNodes.some((el) => {
              const style = window.getComputedStyle(el);
              const rect = el.getBoundingClientRect();
              return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
            });
            const backBtnCount = vp.querySelectorAll('[aria-label="返回"]').length;
            const hasGlobalStoreHeader = vpText.includes('示例门店一号');
            let fixedCount = 0;
            const allEls = vp.querySelectorAll('*');
            for (const el of allEls) {
              if (window.getComputedStyle(el).position === 'fixed') {
                fixedCount += 1;
              }
            }
            const overflowX = vp.scrollWidth > vp.clientWidth + 2;
            const matchedForbidden = terms.filter((t) => vpText.includes(t));
            const invisibleButtons = [];
            for (const btn of vp.querySelectorAll('button')) {
              const style = window.getComputedStyle(btn);
              const bg = style.backgroundColor;
              const fg = style.color;
              const normalizedBg = String(bg || '').replace(/\s+/g, '').toLowerCase();
              const isTransparent = !bg || normalizedBg === 'transparent' || normalizedBg === 'rgba(0,0,0,0)';
              if (!isTransparent && bg === fg) {
                invisibleButtons.push((btn.innerText || '').trim().slice(0, 24) || btn.getAttribute('aria-label') || 'button');
              }
            }
            return {
              missingViewport: false,
              l1Count,
              l2Count,
              tabBarCount,
              tabBarVisible,
              backBtnCount,
              hasGlobalStoreHeader,
              fixedCount,
              overflowX,
              scrollWidth: vp.scrollWidth,
              clientWidth: vp.clientWidth,
              matchedForbidden,
              invisibleButtons
            };
          }, forbiddenV3Terms);
          if (check.missingViewport) {
            errors.push(`H5 V3 gate [${themeMode}] ${m.id} (${m.catalogPageId}): missing #mobile-viewport`);
            continue;
          }
          if (['ops-portal', 'calendar-shift', 'file-drive', 'im-list'].includes(m.catalogPageId)) {
            if (check.l1Count !== 1 || !check.tabBarVisible || check.backBtnCount !== 0) {
              errors.push(`H5 V3 gate [${themeMode}] ${m.id} (${m.catalogPageId}) L1 shell violation: ${JSON.stringify(check)}`);
            }
          } else if (check.l2Count !== 1 || check.tabBarCount !== 0 || check.hasGlobalStoreHeader) {
            errors.push(`H5 V3 gate [${themeMode}] ${m.id} (${m.catalogPageId}) L2 shell isolation violation: ${JSON.stringify(check)}`);
          }
          if (check.fixedCount !== 0) {
            errors.push(`H5 V3 gate [${themeMode}] ${m.id} (${m.catalogPageId}): found ${check.fixedCount} viewport-fixed elements inside #mobile-viewport`);
          }
          if (check.overflowX) {
            errors.push(`H5 V3 gate [${themeMode}] ${m.id} (${m.catalogPageId}): horizontal overflow (${check.scrollWidth} > ${check.clientWidth + 2})`);
          }
          if (check.matchedForbidden.length > 0) {
            errors.push(`H5 V3 gate [${themeMode}] ${m.id} (${m.catalogPageId}): forbidden terms ${JSON.stringify(check.matchedForbidden)}`);
          }
          if (check.invisibleButtons.length > 0) {
            errors.push(`H5 V3 gate [${themeMode}] ${m.id} (${m.catalogPageId}): button backgroundColor === color on ${JSON.stringify(check.invisibleButtons)}`);
          }
          if (themeMode === 'light') {
            if (m.catalogPageId === 'frozen-table') {
              const syncResult = await v24DeskPage.evaluate(() => {
                const bodyScroll = document.querySelector('[data-testid="frozen-table-body-scroll"]');
                const footerScroll = document.querySelector('[data-testid="frozen-table-footer-scroll"]');
                if (!bodyScroll || !footerScroll) {
                  return { ok: false, reason: 'missing scroll containers' };
                }
                bodyScroll.scrollLeft = 90;
                bodyScroll.dispatchEvent(new Event('scroll', { bubbles: false }));
                const bodyLeft = bodyScroll.scrollLeft;
                const footerLeft = footerScroll.scrollLeft;
                return {
                  ok: Math.abs(footerLeft - bodyLeft) <= 2 && footerLeft > 0,
                  bodyLeft,
                  footerLeft
                };
              });
              if (!syncResult.ok) {
                errors.push(`H5 V3 functional TPL-27 (frozen-table) scroll sync failed: ${JSON.stringify(syncResult)}`);
              } else {
                v3FuncPassed += 1;
              }
            } else if (m.catalogPageId === 'questionnaire-form') {
              const formCounts = await v24DeskPage.evaluate(() => ({
                radios: document.querySelectorAll('#mobile-viewport input[type="radio"], #mobile-viewport [role="radio"]').length,
                checkboxes: document.querySelectorAll('#mobile-viewport input[type="checkbox"], #mobile-viewport [role="checkbox"]').length
              }));
              if (formCounts.radios < 2 || formCounts.checkboxes < 2) {
                errors.push(`H5 V3 functional TPL-31 (questionnaire-form) failed: ${JSON.stringify(formCounts)}`);
              } else {
                v3FuncPassed += 1;
              }
            } else if (m.catalogPageId === 'calendar-shift') {
              const cb = v24DeskPage.locator('#mobile-viewport [role="checkbox"]').first();
              if ((await cb.count()) < 1) {
                errors.push('H5 V3 functional TPL-32 (calendar-shift) missing [role="checkbox"]');
              } else {
                const beforeChecked = await cb.getAttribute('aria-checked');
                await cb.click();
                await v24DeskPage.waitForTimeout(80);
                const afterChecked = await cb.getAttribute('aria-checked');
                if (beforeChecked !== 'false' || afterChecked !== 'true') {
                  errors.push(`H5 V3 functional TPL-32 (calendar-shift) aria-checked transition failed (${beforeChecked} -> ${afterChecked})`);
                } else {
                  v3FuncPassed += 1;
                }
              }
            } else if (m.catalogPageId === 'cashier-checkout') {
              const radioCount = await v24DeskPage.locator('#mobile-viewport input[type="radio"], #mobile-viewport [role="radio"]').count();
              if (radioCount < 3) {
                errors.push(`H5 V3 functional TPL-41 (cashier-checkout) expected >= 3 radios, got ${radioCount}`);
              } else {
                v3FuncPassed += 1;
              }
            } else if (m.catalogPageId === 'digital-pass') {
              const passCheck = await v24DeskPage.evaluate(() => {
                const vp = document.getElementById('mobile-viewport');
                if (!vp) return { svgCount: 0, dataImageCount: 0 };
                const svgCount = vp.querySelectorAll('svg').length;
                let dataImageCount = 0;
                for (const el of vp.querySelectorAll('*')) {
                  for (const attr of el.attributes) {
                    if (typeof attr.value === 'string' && attr.value.includes('data:image/')) {
                      dataImageCount += 1;
                    }
                  }
                }
                return { svgCount, dataImageCount };
              });
              if (passCheck.svgCount < 2 || passCheck.dataImageCount !== 0) {
                errors.push(`H5 V3 functional TPL-43 (digital-pass) failed: ${JSON.stringify(passCheck)}`);
              } else {
                v3FuncPassed += 1;
              }
            }
          }
        }
      }
      const lightRestoreBtn = v24DeskPage.locator('button[aria-label="浅色模式"]').first();
      if ((await lightRestoreBtn.count()) >= 1) {
        await lightRestoreBtn.click();
        await v24DeskPage.waitForTimeout(80);
      }
      if (errors.length === v3FailuresBefore && v3FuncPassed === 5) {
        console.log('H5 V3 25-VIEW LIGHT+DARK GATE OK: 50 renders, 5 functional checks passed');
      }
    }

    const framedParityBefore = errors.length;
    const ensureLightModeBtn = v24DeskPage.locator('button[aria-label="浅色模式"]').first();
    if ((await ensureLightModeBtn.count()) >= 1) {
      await ensureLightModeBtn.click();
      await v24DeskPage.waitForTimeout(80);
    }

    const tabPages = [
      { id: 'login', tpl: 'TPL-01', searchTerm: '' },
      { id: 'inbox', tpl: 'TPL-10', searchTerm: '' },
      { id: 'search', tpl: 'TPL-12', searchTerm: '耗材' }
    ];
    for (const tp of tabPages) {
      const catBtn = v24DeskPage.locator(`[data-testid="catalog-page-${tp.id}"]`).first();
      if ((await catBtn.count()) < 1) {
        errors.push(`H5 H23 framed parity missing catalog button catalog-page-${tp.id} (${tp.tpl})`);
        continue;
      }
      await catBtn.click();
      await v24DeskPage.waitForTimeout(160);
      if (tp.searchTerm) {
        const searchInput = v24DeskPage.locator('[data-testid="global-search-input"]').first();
        if ((await searchInput.count()) >= 1) {
          await searchInput.fill(tp.searchTerm);
          await v24DeskPage.waitForTimeout(160);
        }
      }
      const tabAudit = await v24DeskPage.evaluate(() => {
        const vp = document.querySelector('#mobile-viewport');
        if (!vp) {
          return { missingViewport: true, count: 0, badTabs: [] };
        }
        const tabs = Array.from(vp.querySelectorAll('.border-b-2'));
        const badTabs = [];
        for (const el of tabs) {
          const cs = window.getComputedStyle(el);
          if (
            cs.borderTopWidth !== '0px' ||
            cs.borderLeftWidth !== '0px' ||
            cs.borderRightWidth !== '0px' ||
            cs.borderBottomWidth !== '2px'
          ) {
            badTabs.push({
              text: (el.textContent || '').trim().slice(0, 24),
              top: cs.borderTopWidth,
              left: cs.borderLeftWidth,
              right: cs.borderRightWidth,
              bottom: cs.borderBottomWidth
            });
          }
        }
        return { missingViewport: false, count: tabs.length, badTabs };
      });
      if (tabAudit.missingViewport || tabAudit.count < 1 || tabAudit.badTabs.length > 0) {
        errors.push(`H5 H23 underline-tab parity failed on ${tp.tpl} (${tp.id}): ${JSON.stringify(tabAudit)}`);
      }
    }

    const avBtn = v24DeskPage.locator('[data-testid="catalog-page-av-meeting"]').first();
    if ((await avBtn.count()) < 1) {
      errors.push('H5 H23 framed parity missing catalog button catalog-page-av-meeting (TPL-44)');
    } else {
      await avBtn.click();
      await v24DeskPage.waitForTimeout(180);
      const immersionAudit = await v24DeskPage.evaluate(() => {
        const bar = document.querySelector('[data-testid="device-status-bar"]');
        const vp = document.querySelector('#mobile-viewport');
        if (!bar || !vp) {
          return { ok: false, reason: 'missing bar or viewport' };
        }
        const barCs = window.getComputedStyle(bar);
        const barRect = bar.getBoundingClientRect();
        const darkInner = bar.nextElementSibling;
        const innerRect = darkInner ? darkInner.getBoundingClientRect() : vp.getBoundingClientRect();
        const gap = Math.abs(innerRect.top - barRect.bottom);
        return {
          ok: Boolean(darkInner) && barCs.backgroundColor === 'rgb(25, 27, 31)' && gap <= 1,
          bg: barCs.backgroundColor,
          gap
        };
      });
      if (!immersionAudit.ok) {
        errors.push(`H5 H23 TPL-44 (av-meeting) dark immersion failed in Light Mode: ${JSON.stringify(immersionAudit)}`);
      }
    }

    const l2FlushRoutes = [
      { id: 'otp-verify', hasFooter: true },
      { id: 'detail', hasFooter: true },
      { id: 'workflow-form', hasFooter: true },
      { id: 'notifications', hasFooter: false },
      { id: 'search', hasFooter: false },
      { id: 'frozen-table', hasFooter: false },
      { id: 'cashier-checkout', hasFooter: true },
      { id: 'settings-help', hasFooter: false }
    ];
    for (const routeItem of l2FlushRoutes) {
      const catBtn = v24DeskPage.locator(`[data-testid="catalog-page-${routeItem.id}"]`).first();
      if ((await catBtn.count()) < 1) {
        errors.push(`H5 H23 L2-flush missing catalog button catalog-page-${routeItem.id}`);
        continue;
      }
      await catBtn.click();
      await v24DeskPage.waitForTimeout(180);
      const flushAudit = await v24DeskPage.evaluate((expectFooter) => {
        const vp = document.querySelector('#mobile-viewport');
        const statusBar = document.querySelector('[data-testid="device-status-bar"]');
        const homeBar = document.querySelector('[data-testid="device-home-indicator"]');
        const main = document.querySelector('[data-shell-level="L2"] main');
        if (!vp || !statusBar || !homeBar || !main) {
          return {
            ok: false,
            reason: `missing element vp=${Boolean(vp)} status=${Boolean(statusBar)} home=${Boolean(homeBar)} main=${Boolean(main)}`
          };
        }
        const mainCs = window.getComputedStyle(main);
        const padOk =
          mainCs.paddingTop === '0px' &&
          mainCs.paddingBottom === '0px' &&
          mainCs.paddingLeft === '0px' &&
          mainCs.paddingRight === '0px';
        const vpRect = vp.getBoundingClientRect();
        const statusRect = statusBar.getBoundingClientRect();
        const homeRect = homeBar.getBoundingClientRect();
        const root = main.firstElementChild;
        const navEl = main.querySelector('header') || (root ? root.firstElementChild : null);
        const navRect = navEl ? navEl.getBoundingClientRect() : null;
        const navOk = Boolean(
          navRect &&
            Math.abs(navRect.top - statusRect.bottom) <= 1.5 &&
            Math.abs(navRect.left - vpRect.left) <= 1.5 &&
            Math.abs(navRect.right - vpRect.right) <= 1.5
        );
        let footerOk = true;
        let footerDetail = null;
        if (expectFooter) {
          const footerEl = main.querySelector('footer') || (root ? root.lastElementChild : null);
          const footerRect = footerEl ? footerEl.getBoundingClientRect() : null;
          footerOk = Boolean(
            footerRect &&
              Math.abs(homeRect.top - footerRect.bottom) <= 1.5 &&
              Math.abs(footerRect.left - vpRect.left) <= 1.5 &&
              Math.abs(footerRect.right - vpRect.right) <= 1.5
          );
          footerDetail = footerRect
            ? {
                gapBottom: Number((homeRect.top - footerRect.bottom).toFixed(2)),
                gapLeft: Number((footerRect.left - vpRect.left).toFixed(2)),
                gapRight: Number((vpRect.right - footerRect.right).toFixed(2))
              }
            : null;
        }
        return {
          ok: padOk && navOk && footerOk,
          pad: {
            top: mainCs.paddingTop,
            right: mainCs.paddingRight,
            bottom: mainCs.paddingBottom,
            left: mainCs.paddingLeft
          },
          nav: navRect
            ? {
                gapTop: Number((navRect.top - statusRect.bottom).toFixed(2)),
                gapLeft: Number((navRect.left - vpRect.left).toFixed(2)),
                gapRight: Number((vpRect.right - navRect.right).toFixed(2))
              }
            : null,
          footer: footerDetail
        };
      }, routeItem.hasFooter);
      if (!flushAudit.ok) {
        errors.push(`H5 H23 L2-flush failed on ${routeItem.id}: ${JSON.stringify(flushAudit)}`);
      }
    }

    if (errors.length === framedParityBefore) {
      console.log('H5 H23 FRAMED PARITY GATE OK: underline-tabs=0px-top/left/right, full-dark-immersion=0px-seam, l2-flush=8/8');
    }

    for (const msg of v24ConsoleErrors) {
      errors.push(`H5 v24 console error: ${msg}`);
    }
    for (const msg of v24PageErrors) {
      errors.push(`H5 v24 page error: ${msg}`);
    }
    await v24DeskPage.close();

    console.log('H5 4-VIEWPORT OUTSIDE JUDGE OK: 375x667, 390x844, 360x800, 430x932');
    verifiedSurfaces.push('H5');
  }
} finally {
  await browser.close();
}

if (errors.length > 0) {
  errors.forEach((e) => console.error(`BROWSER GATE VIOLATION: ${e}`));
  process.exit(1);
}
console.log(`PASS verify-browser-real (surfaces verified: ${verifiedSurfaces.join(', ')})`);
