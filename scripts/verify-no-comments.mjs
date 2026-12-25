import fs from 'node:fs';
import path from 'node:path';

const EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.css']);
const IGNORE_DIRS = new Set(['node_modules', '.next', 'out', 'dist', '.git']);
const IGNORE_FILES = new Set(['next-env.d.ts']);

function stripStrings(source) {
  let out = '';
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += ' ';
      i++;
      while (i < source.length) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i++;
          break;
        }
        out += source[i] === '\n' ? '\n' : ' ';
        i++;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

export function scanCodeComments(source) {
  const sanitized = stripStrings(source);
  const issues = [];
  const lines = sanitized.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes('//') || line.includes('/*') || line.includes('*/')) {
      issues.push({ line: idx + 1, snippet: line.trim() });
    }
  });
  return issues;
}

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, acc);
    } else if (EXTS.has(path.extname(entry.name)) && !IGNORE_FILES.has(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

if (process.argv.includes('--self-test')) {
  const probe = scanCodeComments('const a = 1; // forbidden comment\nconst b = 2;');
  if (probe.length === 0) {
    console.error('SELF-TEST FAILED: verify-no-comments did not catch injected comment');
    process.exit(1);
  }
  console.log('SELF-TEST PASSED: verify-no-comments caught injected comment');
  process.exit(0);
}

const root = process.cwd();
const files = [
  ...walk(path.join(root, 'apps')),
  ...walk(path.join(root, 'scripts'))
];

let failed = 0;
for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const hits = scanCodeComments(content);
  if (hits.length > 0) {
    failed += hits.length;
    console.error(`COMMENT VIOLATION ${path.relative(root, file)} line ${hits[0].line}`);
  }
}

if (failed > 0) {
  process.exit(1);
}
console.log(`PASS verify-no-comments (${files.length} files clean)`);
