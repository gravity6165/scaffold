import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function distillToMarkdown(iaReport, traceBundle) {
  const lines = [
    '# Screen IA & Interaction State Report',
    '',
    `- Generated At: ${new Date().toISOString()}`,
    '- Clean-Room Mode: brand assets, screenshots, and raw copy stripped',
    ''
  ];

  if (iaReport) {
    lines.push('## Static IA Structure Summary');
    lines.push('');
    lines.push(`- Target Directory: \`${iaReport.targetDir}\``);
    lines.push(`- Total Screens Scanned: ${iaReport.totalScreens}`);
    lines.push(`- SRP Violations: ${iaReport.violatingScreens}`);
    lines.push('');
    lines.push('| Screen | Archetype | Families | Max | Status | Notes |');
    lines.push('| --- | --- | --- | --- | --- | --- |');
    for (const s of iaReport.screens || []) {
      const fams = (s.widgetFamilies || []).join(', ') || 'none';
      const status = s.srpViolation ? 'FAIL' : 'PASS';
      const notes = (s.reasons || []).join('; ') || '-';
      lines.push(`| \`${s.file}\` | ${s.inferredArchetype} | ${fams} | ${s.maxAllowedFamilies} | ${status} | ${notes} |`);
    }
    lines.push('');
  }

  if (traceBundle) {
    lines.push('## Dynamic H5 State Trace Summary');
    lines.push('');
    lines.push(`- Profile: \`${traceBundle.name}\` (${traceBundle.viewport.width}x${traceBundle.viewport.height} @${traceBundle.viewport.deviceScaleFactor}x)`);
    lines.push(`- Total Duration: ${traceBundle.totalDurationMs}ms`);
    lines.push('');
    lines.push('| State | Action | Elapsed (ms) | Buttons | Inputs | KPIs | Alerts |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');
    for (const st of traceBundle.states || []) {
      const m = st.metrics || {};
      lines.push(`| ${st.state} | ${st.action} | ${st.elapsedMs} | ${m.buttonCount ?? 0} | ${m.inputCount ?? 0} | ${m.kpiCount ?? 0} | ${m.alertCardCount ?? 0} |`);
    }
    lines.push('');
  }

  lines.push('## Remediation Guidance');
  lines.push('');
  lines.push('- Keep `launcher` screens limited to `org-context-header`, `tile-quick-search`, and `categorized-tile-grid` (`maxDistinctWidgetFamilies: 1`).');
  lines.push('- Route `kpiSummary` to `analytics-overview` and `pendingApprovals` / `operationAlerts` to `inbox-action-list`.');
  lines.push('- Apply feedback rhythm thresholds from `design-knowledge/feedback-rhythm.json` (delay 200ms, toast 2000ms, retryable error banner with preserved inputs).');
  lines.push('');

  return lines.join('\n');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const args = process.argv.slice(2);
  const iaIdx = args.indexOf('--ia');
  const traceIdx = args.indexOf('--trace');
  const outIdx = args.indexOf('--out');

  const iaPath = iaIdx >= 0 ? args[iaIdx + 1] : null;
  const tracePath = traceIdx >= 0 ? args[traceIdx + 1] : null;
  const outPath = outIdx >= 0 ? args[outIdx + 1] : 'artifacts/design-miner/screen-ia-report.md';

  const root = process.cwd();
  const positional = args.find((arg, idx) => {
    if (arg.startsWith('--')) return false;
    if (iaIdx >= 0 && idx === iaIdx + 1) return false;
    if (traceIdx >= 0 && idx === traceIdx + 1) return false;
    if (outIdx >= 0 && idx === outIdx + 1) return false;
    return true;
  });

  const resolvedTracePath = tracePath
    ? path.resolve(root, tracePath)
    : (positional ? path.resolve(root, positional, 'trace-bundle.json') : null);
  const resolvedIaPath = iaPath
    ? path.resolve(root, iaPath)
    : (positional && fs.existsSync(path.resolve(root, positional, 'ia-report.json'))
      ? path.resolve(root, positional, 'ia-report.json')
      : null);
  const resolvedOutPath = outIdx >= 0
    ? path.resolve(root, outPath)
    : (positional
      ? path.resolve(root, positional, 'screen-ia-report.md')
      : path.resolve(root, 'artifacts/design-miner/screen-ia-report.md'));

  const iaReport = resolvedIaPath && fs.existsSync(resolvedIaPath)
    ? JSON.parse(fs.readFileSync(resolvedIaPath, 'utf8'))
    : null;
  const traceBundle = resolvedTracePath && fs.existsSync(resolvedTracePath)
    ? JSON.parse(fs.readFileSync(resolvedTracePath, 'utf8'))
    : null;

  const md = distillToMarkdown(iaReport, traceBundle);
  fs.mkdirSync(path.dirname(resolvedOutPath), { recursive: true });
  fs.writeFileSync(resolvedOutPath, md, 'utf8');
  console.log(`DISTILLED ${path.relative(root, resolvedOutPath)}`);
}
