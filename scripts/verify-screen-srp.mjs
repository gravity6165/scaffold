import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const REQUIRED_CONTRACTS = [
  'workbench-launcher.json',
  'inbox-action-list.json',
  'analytics-overview.json',
  'record-detail.json',
  'single-biz-form.json'
];

const REQUIRED_STATE_MACHINES = [
  'approval-action.json',
  'field-checkin.json',
  'list-pagination-error.json',
  'form-submit-retry.json',
  'auth-401-refresh.json'
];

const VALID_ARCHETYPES = new Set(['launcher', 'inbox', 'analytics', 'detail', 'form']);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function validateKnowledgeSchemas(root) {
  const errors = [];
  const rulesPath = path.join(root, 'design-knowledge/ia-srp-rules.json');
  const rhythmPath = path.join(root, 'design-knowledge/feedback-rhythm.json');

  if (!fs.existsSync(rulesPath)) {
    errors.push('Missing design-knowledge/ia-srp-rules.json');
  }
  if (!fs.existsSync(rhythmPath)) {
    errors.push('Missing design-knowledge/feedback-rhythm.json');
  }

  for (const name of REQUIRED_CONTRACTS) {
    const filePath = path.join(root, 'design-knowledge/screen-ia-contracts', name);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing IA contract: design-knowledge/screen-ia-contracts/${name}`);
      continue;
    }
    try {
      const data = readJson(filePath);
      if (!data.id || !data.archetype || !VALID_ARCHETYPES.has(data.archetype)) {
        errors.push(`Invalid archetype in ${name}`);
      }
      if (!Array.isArray(data.allowedRegions) || data.allowedRegions.length === 0) {
        errors.push(`Missing allowedRegions in ${name}`);
      }
      if (!Array.isArray(data.forbiddenElements) || data.forbiddenElements.length === 0) {
        errors.push(`Missing forbiddenElements in ${name}`);
      }
    } catch (err) {
      errors.push(`Invalid JSON in ${name}: ${err.message}`);
    }
  }

  let validStateMachineCount = 0;
  for (const name of REQUIRED_STATE_MACHINES) {
    const filePath = path.join(root, 'design-knowledge/interaction-state-machines', name);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing state machine: design-knowledge/interaction-state-machines/${name}`);
      continue;
    }
    try {
      const data = readJson(filePath);
      const states = data.states || {};
      if (name === 'auth-401-refresh.json') {
        if (!data.id || !data.initial || !states['refreshing-token']) {
          errors.push(`State machine ${name} must define id, initial, and refreshing-token state`);
        } else {
          validStateMachineCount += 1;
        }
        continue;
      }
      const hasLoadingOrAcquiring = Boolean(states.loading || states.acquiring);
      if (!data.id || data.initial !== 'initial' || !hasLoadingOrAcquiring) {
        errors.push(`State machine ${name} must have initial and loading/acquiring states`);
      }
      if (!states.submitting || states.submitting.meta?.ctaLocked !== true || states.submitting.meta?.indicatorDelayMs !== 200) {
        errors.push(`State machine ${name} submitting state must lock CTA and set indicatorDelayMs=200`);
      }
      if (!states.success || states.success.meta?.toast?.durationMs !== 2000) {
        errors.push(`State machine ${name} success state must set toast.durationMs=2000`);
      }
      if (
        !states['retryable-error'] ||
        states['retryable-error'].meta?.preserveInput !== true ||
        states['retryable-error'].meta?.banner?.persistent !== true ||
        states['retryable-error'].meta?.banner?.hasRetryAction !== true
      ) {
        errors.push(`State machine ${name} retryable-error must preserve input and render persistent retry banner`);
      }
      validStateMachineCount += 1;
    } catch (err) {
      errors.push(`Invalid JSON in ${name}: ${err.message}`);
    }
  }

  if (validStateMachineCount < 5) {
    errors.push(`Expected >= 5 valid state machines, found ${validStateMachineCount}`);
  }

  return errors;
}

export function checkV23Primitives(sources) {
  const errors = [];
  const {
    button = '',
    toastHost = '',
    empty = '',
    tabBar = '',
    uiIndex = '',
    detailView = '',
    exists = {}
  } = sources;

  if (!button.includes("'auto'") || !button.includes('loadingText')) {
    errors.push("MobileButton.tsx must support 'auto' loading and loadingText");
  }
  if (
    !toastHost.includes('allowMultiple') ||
    !toastHost.includes('duration') ||
    !toastHost.includes('maskClickable')
  ) {
    errors.push('MobileToastHost.tsx must support singleton replacement, duration, and maskClickable');
  }
  if (
    !empty.includes('disconnected') ||
    !empty.includes('busy') ||
    !empty.includes('fullPage')
  ) {
    errors.push('MobileEmpty.tsx must support status (disconnected, busy) and fullPage');
  }
  if (!tabBar.includes('99+')) {
    errors.push('MobileTabBar.tsx must enforce 99+ badge cap');
  }
  for (const name of ['MobileSkeleton', 'MobilePullToRefresh', 'MobileInfiniteScroll']) {
    if (exists[name] === false) {
      errors.push(`Missing apps/h5-mobile/src/components/mobile/ui/${name}.tsx`);
    }
    if (!uiIndex.includes(name)) {
      errors.push(`apps/h5-mobile/src/components/mobile/ui/index.ts must export ${name}`);
    }
  }
  if (!detailView.includes('detail-bpm-overflow-sheet') || !detailView.includes('revisionId')) {
    errors.push('DetailView.tsx must contain detail-bpm-overflow-sheet and revisionId');
  }
  return errors;
}

export function checkLauncherSrp(source, contract, rules) {
  const errors = [];
  const kpiMarkers = ['m-kpi-float', 'kpi-summary'];
  const kpiLabelMarkers = ['待审批', '经营异常'];
  const alertMarkers = ['经营动态预警', 'alert.title', 'm-agent-strip', 'alerts.map'];

  if (rules.workbenchLauncher?.forbidKpiCards !== false) {
    for (const marker of kpiMarkers) {
      if (source.includes(marker)) {
        errors.push(`Launcher contains forbidden KPI card marker: ${marker}`);
      }
    }
    for (const label of kpiLabelMarkers) {
      const kpiBlockRegex = new RegExp(`kpi[\\s\\S]{0,400}${label}`, 'i');
      if (kpiBlockRegex.test(source)) {
        errors.push(`Launcher contains forbidden KPI block for label: ${label}`);
      }
    }
  }

  if (rules.workbenchLauncher?.forbidAlertFeed !== false) {
    for (const marker of alertMarkers) {
      if (source.includes(marker)) {
        errors.push(`Launcher contains forbidden inline alert feed marker: ${marker}`);
      }
    }
  }

  const requiredMarkers = contract.requiredCodeMarkers || ['data-screen-archetype="launcher"', 'workbench-tile-group'];
  for (const req of requiredMarkers) {
    if (!source.includes(req)) {
      errors.push(`Launcher missing required component marker: ${req}`);
    }
  }

  return errors;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const root = process.cwd();
  const schemaErrors = validateKnowledgeSchemas(root);
  if (schemaErrors.length > 0) {
    schemaErrors.forEach((e) => console.error(`SCHEMA ERROR: ${e}`));
    process.exit(1);
  }

  const rules = readJson(path.join(root, 'design-knowledge/ia-srp-rules.json'));
  const contract = readJson(path.join(root, 'design-knowledge/screen-ia-contracts/workbench-launcher.json'));

  if (process.argv.includes('--self-test')) {
    const pollutedFixture = [
      'export function WorkspaceView() {',
      '  return (',
      '    <div data-screen-archetype="launcher">',
      '      <header>',
      '        <div className="m-kpi-float"><span>待审批</span><span>经营异常</span></div>',
      '      </header>',
      '      <section data-testid="workbench-tile-group" />',
      '      <section><h2>经营动态预警</h2>{alerts.map((alert) => (<div className="m-agent-strip">{alert.title}</div>))}</section>',
      '    </div>',
      '  );',
      '}'
    ].join('\n');

    const pureFixture = [
      'export function WorkspaceView() {',
      '  return (',
      '    <div data-screen-archetype="launcher">',
      '      <section data-testid="workbench-tile-group" />',
      '    </div>',
      '  );',
      '}'
    ].join('\n');

    const badV23Fixture = {
      button: 'export function MobileButton() {}',
      toastHost: 'export function MobileToastProvider() {}',
      empty: 'export function MobileEmpty() {}',
      tabBar: 'export function MobileTabBar() {}',
      uiIndex: 'export { MobileButton } from "./MobileButton";',
      detailView: 'export function DetailView() {}',
      exists: { MobileSkeleton: false, MobilePullToRefresh: false, MobileInfiniteScroll: false }
    };

    const goodV23Fixture = {
      button: "loading?: boolean | 'auto'; loadingText?: string;",
      toastHost: 'allowMultiple duration maskClickable',
      empty: 'disconnected busy fullPage',
      tabBar: "tab.badge > 99 ? '99+' : tab.badge",
      uiIndex: 'MobileSkeleton MobilePullToRefresh MobileInfiniteScroll',
      detailView: 'detail-bpm-overflow-sheet revisionId',
      exists: { MobileSkeleton: true, MobilePullToRefresh: true, MobileInfiniteScroll: true }
    };

    const negErrors = checkLauncherSrp(pollutedFixture, contract, rules);
    const posErrors = checkLauncherSrp(pureFixture, contract, rules);
    const v23NegErrors = checkV23Primitives(badV23Fixture);
    const v23PosErrors = checkV23Primitives(goodV23Fixture);

    if (negErrors.length === 0 || posErrors.length > 0 || v23NegErrors.length < 5 || v23PosErrors.length > 0) {
      console.error('SELF-TEST FAILED: verify-screen-srp probe mismatch', {
        negErrors,
        posErrors,
        v23NegErrors,
        v23PosErrors
      });
      process.exit(1);
    }

    console.log(`SELF-TEST PASSED: verify-screen-srp (schemas=ok, negativeCaught=${negErrors.length}, v23NegativeCaught=${v23NegErrors.length}, positiveErrors=0)`);
    process.exit(0);
  }

  const workspacePath = path.join(root, 'apps/h5-mobile/src/views/WorkspaceView.tsx');
  const source = fs.readFileSync(workspacePath, 'utf8');
  const errors = checkLauncherSrp(source, contract, rules);

  const readIfExists = (relPath) => {
    const abs = path.join(root, relPath);
    return fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
  };
  const v23Errors = checkV23Primitives({
    button: readIfExists('apps/h5-mobile/src/components/mobile/ui/MobileButton.tsx'),
    toastHost: readIfExists('apps/h5-mobile/src/components/mobile/overlays/MobileToastHost.tsx'),
    empty: readIfExists('apps/h5-mobile/src/components/mobile/ui/MobileEmpty.tsx'),
    tabBar: readIfExists('apps/h5-mobile/src/components/mobile/ui/MobileTabBar.tsx'),
    uiIndex: readIfExists('apps/h5-mobile/src/components/mobile/ui/index.ts'),
    detailView: readIfExists('apps/h5-mobile/src/views/DetailView.tsx'),
    exists: {
      MobileSkeleton: fs.existsSync(path.join(root, 'apps/h5-mobile/src/components/mobile/ui/MobileSkeleton.tsx')),
      MobilePullToRefresh: fs.existsSync(path.join(root, 'apps/h5-mobile/src/components/mobile/ui/MobilePullToRefresh.tsx')),
      MobileInfiniteScroll: fs.existsSync(path.join(root, 'apps/h5-mobile/src/components/mobile/ui/MobileInfiniteScroll.tsx'))
    }
  });
  errors.push(...v23Errors);

  if (errors.length > 0) {
    errors.forEach((e) => console.error(`SCREEN SRP VIOLATION: ${e}`));
    process.exit(1);
  }

  console.log('PASS verify-screen-srp (5 contracts, 5 state machines, v23 primitives ok, WorkspaceView launcher clean)');
}
