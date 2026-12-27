import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const cmdIdx = args.indexOf('--cmd');
const selfTest = args.includes('--self-test');
const command = cmdIdx >= 0 && args[cmdIdx + 1]
  ? args[cmdIdx + 1]
  : selfTest
    ? 'npm run verify:self-test'
    : 'npm run verify';

const startedAt = Date.now();
const child = spawn(command, { shell: true, env: process.env });

let stdout = '';
let stderr = '';
child.stdout.on('data', (chunk) => {
  stdout += chunk.toString('utf8');
});
child.stderr.on('data', (chunk) => {
  stderr += chunk.toString('utf8');
});

child.on('exit', (code) => {
  const exitCode = code ?? 1;
  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
  const combined = `${stdout}\n${stderr}`;
  if (exitCode === 0) {
    const passMatch = combined.match(/ALL\s+(\d+)\s+GATES\s+PASSED(?:\s+\(([^)]+)\))?/);
    const gateLabel = passMatch ? `${passMatch[1]}/${passMatch[1]} gates` : 'ok';
    const modeLabel = passMatch && passMatch[2] ? ` ${passMatch[2]}` : '';
    console.log(`PASS verify-silent (${gateLabel}${modeLabel}, ${elapsedSec}s)`);
    process.exit(0);
  }
  const failMatch = combined.match(/GATE FAILED\s*\(([^)]+)\):\s*([^\n]+)/);
  const summary = failMatch ? `${failMatch[1]} ${failMatch[2].trim()}` : `exit=${exitCode}`;
  process.stderr.write(`FAIL verify-silent (${summary}, ${elapsedSec}s)\n`);
  if (stdout.trim().length > 0) {
    process.stderr.write(`${stdout.trim()}\n`);
  }
  if (stderr.trim().length > 0) {
    process.stderr.write(`${stderr.trim()}\n`);
  }
  process.exit(exitCode);
});
