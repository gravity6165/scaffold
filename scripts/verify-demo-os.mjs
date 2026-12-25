import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function checkDemoShellProtocol(proto) {
  const errors = [];
  if (!proto || typeof proto !== 'object') {
    errors.push('demo-shell-protocol.json is missing or invalid JSON');
    return errors;
  }
  if (!Array.isArray(proto.pillars) || proto.pillars.length !== 6) {
    errors.push(`demo-shell-protocol.json must define exactly 6 pillars (got ${Array.isArray(proto.pillars) ? proto.pillars.length : 0})`);
  }
  if (!Array.isArray(proto.personas) || proto.personas.length !== 3) {
    errors.push(`demo-shell-protocol.json must define exactly 3 personas (got ${Array.isArray(proto.personas) ? proto.personas.length : 0})`);
  }
  if (proto.directorConsolePlacement?.desktopOutsideFrame !== true) {
    errors.push('demo-shell-protocol.json directorConsolePlacement.desktopOutsideFrame must be true');
  }
  if (!Array.isArray(proto.antiCrashGates) || proto.antiCrashGates.length !== 4) {
    errors.push(`demo-shell-protocol.json must define exactly 4 antiCrashGates (got ${Array.isArray(proto.antiCrashGates) ? proto.antiCrashGates.length : 0})`);
  }
  return errors;
}

function checkFlowEngineProtocol(proto) {
  const errors = [];
  if (!proto || typeof proto !== 'object') {
    errors.push('flow-engine-protocol.json is missing or invalid JSON');
    return errors;
  }
  if (!Array.isArray(proto.tiers) || proto.tiers.length !== 3) {
    errors.push(`flow-engine-protocol.json must define exactly 3 tiers (got ${Array.isArray(proto.tiers) ? proto.tiers.length : 0})`);
  }
  if (!Array.isArray(proto.phases) || proto.phases.length !== 5) {
    errors.push(`flow-engine-protocol.json must define exactly 5 phases (got ${Array.isArray(proto.phases) ? proto.phases.length : 0})`);
  }
  const statusKeys = proto.statusToPhase && typeof proto.statusToPhase === 'object' ? Object.keys(proto.statusToPhase) : [];
  if (statusKeys.length !== 8) {
    errors.push(`flow-engine-protocol.json must define exactly 8 statusToPhase mappings (got ${statusKeys.length})`);
  }
  if (!Array.isArray(proto.actions) || proto.actions.length !== 8) {
    errors.push(`flow-engine-protocol.json must define exactly 8 actions (got ${Array.isArray(proto.actions) ? proto.actions.length : 0})`);
  }
  if (!Array.isArray(proto.projections) || proto.projections.length !== 3) {
    errors.push(`flow-engine-protocol.json must define exactly 3 projections (got ${Array.isArray(proto.projections) ? proto.projections.length : 0})`);
  }
  if (proto.singleSourceAuditTrail !== true) {
    errors.push('flow-engine-protocol.json singleSourceAuditTrail must be true');
  }
  return errors;
}

const REQUIRED_STORE_METHODS = [
  'createApproval',
  'advanceApproval',
  'returnApproval',
  'resubmitApproval',
  'withdrawApproval',
  'addSignApproval',
  'setActivePersona',
  'triggerPushBanner'
];

function checkStoreText(storeText) {
  const errors = [];
  if (!storeText) {
    errors.push('h5Store.tsx is missing');
    return errors;
  }
  for (const method of REQUIRED_STORE_METHODS) {
    if (!storeText.includes(method)) {
      errors.push(`h5Store.tsx missing required Demo OS method "${method}"`);
    }
  }
  const resetIdx = storeText.indexOf('const resetAllData =');
  if (resetIdx === -1) {
    errors.push('h5Store.tsx missing resetAllData implementation');
  } else {
    const resetBlock = storeText.slice(resetIdx, resetIdx + 1400);
    if (!resetBlock.includes('createInitialState') && !resetBlock.includes('activePersona') && !resetBlock.includes('activePushBanner')) {
      errors.push('h5Store.tsx resetAllData must restore initial Demo OS state');
    }
  }
  return errors;
}

function checkShellWiring(filesMap) {
  const errors = [];
  const requiredFiles = ['pushBanner', 'directorConsole', 'loginView', 'settingsHelpView'];
  for (const key of requiredFiles) {
    if (!filesMap[key]) {
      errors.push(`missing required Demo OS component/view: ${key}`);
    }
  }
  if (!filesMap.appText || !filesMap.appText.includes('MobilePushBanner')) {
    errors.push('App.tsx must mount MobilePushBanner');
  }
  if (!filesMap.appText || !filesMap.appText.includes('LoginView')) {
    errors.push('App.tsx must render LoginView when logged out');
  }
  if (!filesMap.appText || !filesMap.appText.includes('activePersona')) {
    errors.push('App.tsx must wire activePersona into AppShell');
  }
  if (!filesMap.devicePreviewText || !filesMap.devicePreviewText.includes('DirectorConsole')) {
    errors.push('DevicePreview.tsx must render DirectorConsole outside phone frame');
  }
  if (!filesMap.routerText || !filesMap.routerText.includes('settings-help') || !filesMap.routerText.includes('SettingsHelpView')) {
    errors.push('SecondaryViewRouter.tsx must register settings-help route with SettingsHelpView');
  }
  return errors;
}

function checkSensoryHooks(verifyText, captureText, checkinText) {
  const errors = [];
  if (!verifyText || !verifyText.includes('sim-scanner-viewfinder')) {
    errors.push('SingleScanView.tsx missing sim-scanner-viewfinder hook');
  }
  if (!captureText || !captureText.includes('sim-watermark-photo')) {
    errors.push('CaptureView.tsx missing sim-watermark-photo hook');
  }
  if (!checkinText || !checkinText.includes('sim-geofence-toggle')) {
    errors.push('CheckinView.tsx missing sim-geofence-toggle hook');
  }
  return errors;
}

function runSelfTest() {
  const badShell = checkDemoShellProtocol({ pillars: [1], personas: [], directorConsolePlacement: { desktopOutsideFrame: false }, antiCrashGates: [] });
  const goodShell = checkDemoShellProtocol({
    pillars: Array.from({ length: 6 }, (_, i) => ({ id: `p${i}` })),
    personas: Array.from({ length: 3 }, (_, i) => ({ id: `r${i}` })),
    directorConsolePlacement: { desktopOutsideFrame: true },
    antiCrashGates: Array.from({ length: 4 }, (_, i) => ({ id: `g${i}` }))
  });

  const badFlow = checkFlowEngineProtocol({ tiers: [], phases: [], statusToPhase: {}, actions: [], projections: [], singleSourceAuditTrail: false });
  const goodFlow = checkFlowEngineProtocol({
    tiers: [1, 2, 3],
    phases: [1, 2, 3, 4, 5],
    statusToPhase: { s1: 'draft', s2: 'pending', s3: 'in_progress', s4: 'returned', s5: 'terminal', s6: 'terminal', s7: 'terminal', s8: 'terminal' },
    actions: [1, 2, 3, 4, 5, 6, 7, 8],
    projections: [1, 2, 3],
    singleSourceAuditTrail: true
  });

  const badStore = checkStoreText('export const store = {};');
  const goodStore = checkStoreText(`${REQUIRED_STORE_METHODS.join(' ')} const resetAllData = () => { const next = createInitialState(); };`);

  const badWiring = checkShellWiring({ pushBanner: false, directorConsole: false, loginView: false, settingsHelpView: false, appText: '', devicePreviewText: '', routerText: '' });
  const goodWiring = checkShellWiring({
    pushBanner: true,
    directorConsole: true,
    loginView: true,
    settingsHelpView: true,
    appText: 'MobilePushBanner LoginView activePersona',
    devicePreviewText: 'DirectorConsole',
    routerText: 'settings-help SettingsHelpView'
  });

  const badSensory = checkSensoryHooks('', '', '');
  const goodSensory = checkSensoryHooks('sim-scanner-viewfinder', 'sim-watermark-photo', 'sim-geofence-toggle');

  const allBadCaught =
    badShell.length >= 4 &&
    badFlow.length >= 6 &&
    badStore.length >= REQUIRED_STORE_METHODS.length &&
    badWiring.length >= 9 &&
    badSensory.length === 3;

  const allGoodPassed =
    goodShell.length === 0 &&
    goodFlow.length === 0 &&
    goodStore.length === 0 &&
    goodWiring.length === 0 &&
    goodSensory.length === 0;

  if (!allBadCaught || !allGoodPassed) {
    console.error('SELF-TEST FAILED: verify-demo-os', {
      badCounts: [badShell.length, badFlow.length, badStore.length, badWiring.length, badSensory.length],
      goodCounts: [goodShell.length, goodFlow.length, goodStore.length, goodWiring.length, goodSensory.length]
    });
    process.exit(1);
  }
  console.log('SELF-TEST PASSED: verify-demo-os (negative & positive probes verified)');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
    process.exit(0);
  }

  const root = process.cwd();
  const readJson = (rel) => {
    const full = path.join(root, rel);
    return fs.existsSync(full) ? JSON.parse(fs.readFileSync(full, 'utf8')) : null;
  };
  const readText = (rel) => {
    const full = path.join(root, rel);
    return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
  };

  const shellProto = readJson('design-knowledge/demo-shell-protocol.json');
  const flowProto = readJson('design-knowledge/flow-engine-protocol.json');
  const storeText = readText('apps/h5-mobile/src/store/h5Store.tsx');
  const appText = readText('apps/h5-mobile/src/App.tsx');
  const devicePreviewText = readText('apps/h5-mobile/src/device/DevicePreview.tsx');
  const routerText = readText('apps/h5-mobile/src/views/SecondaryViewRouter.tsx');

  const verifyText = readText('apps/h5-mobile/src/views/v3/SingleScanView.tsx');
  const captureText = readText('apps/h5-mobile/src/views/CaptureView.tsx');
  const checkinText = readText('apps/h5-mobile/src/views/CheckinView.tsx');

  const errors = [
    ...checkDemoShellProtocol(shellProto),
    ...checkFlowEngineProtocol(flowProto),
    ...checkStoreText(storeText),
    ...checkShellWiring({
      pushBanner: fs.existsSync(path.join(root, 'apps/h5-mobile/src/components/mobile/overlays/MobilePushBanner.tsx')),
      directorConsole: fs.existsSync(path.join(root, 'apps/h5-mobile/src/device/DirectorConsole.tsx')),
      loginView: fs.existsSync(path.join(root, 'apps/h5-mobile/src/views/LoginView.tsx')),
      settingsHelpView: fs.existsSync(path.join(root, 'apps/h5-mobile/src/views/SettingsHelpView.tsx')),
      appText,
      devicePreviewText,
      routerText
    }),
    ...checkSensoryHooks(verifyText, captureText, checkinText)
  ];

  if (errors.length > 0) {
    errors.forEach((e) => console.error(`DEMO OS GATE VIOLATION: ${e}`));
    process.exit(1);
  }
  console.log('PASS verify-demo-os (protocols, store engine, shell wiring, sensory hooks clean)');
}
