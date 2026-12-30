import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const HOOK_NAMES = new Set([
  'useState',
  'useEffect',
  'useMemo',
  'useCallback',
  'useRef',
  'useContext',
  'useReducer',
  'useLayoutEffect',
  'useImperativeHandle',
  'useDebugValue',
  'useDeferredValue',
  'useTransition',
  'useId',
  'useSyncExternalStore',
  'useInsertionEffect',
  'useOptimistic',
  'useActionState',
]);

const CONTROL_KEYWORDS = new Set(['if', 'else', 'for', 'while', 'do', 'switch', 'try', 'catch', 'finally']);

function walkTsFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'out' || entry.name === 'dist') continue;
      out.push(...walkTsFiles(full));
    } else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      out.push(full);
    }
  }
  return out;
}

function tokenize(source) {
  const tokens = [];
  const len = source.length;
  let i = 0;
  let line = 1;

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    if (ch === '\n') {
      line += 1;
      i += 1;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && source[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') line += 1;
        i += 1;
      }
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      const q = ch;
      const startLine = line;
      i += 1;
      while (i < len) {
        if (source[i] === '\\') {
          if (source[i + 1] === '\n') line += 1;
          i += 2;
          continue;
        }
        if (source[i] === '\n') line += 1;
        if (source[i] === q) {
          i += 1;
          break;
        }
        i += 1;
      }
      tokens.push({ type: 'str', value: q, line: startLine });
      continue;
    }
    if (ch === '=' && next === '>') {
      tokens.push({ type: 'arrow', value: '=>', line });
      i += 2;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const start = i;
      while (i < len && /[A-Za-z0-9_$]/.test(source[i])) i += 1;
      tokens.push({ type: 'id', value: source.slice(start, i), line });
      continue;
    }
    if (/[0-9]/.test(ch)) {
      const start = i;
      while (i < len && /[0-9._a-zA-Z]/.test(source[i])) i += 1;
      tokens.push({ type: 'num', value: source.slice(start, i), line });
      continue;
    }
    tokens.push({ type: 'punc', value: ch, line });
    i += 1;
  }
  return tokens;
}

function skipBalanced(tokens, idx, openCh, closeCh) {
  let depth = 0;
  let i = idx;
  while (i < tokens.length) {
    if (tokens[i].type === 'punc' && tokens[i].value === openCh) depth += 1;
    else if (tokens[i].type === 'punc' && tokens[i].value === closeCh) {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return tokens.length - 1;
}

function isHookCallAt(tokens, idx) {
  const t = tokens[idx];
  if (!t || t.type !== 'id') return null;
  let name = t.value;
  let afterIdx = idx + 1;

  if (name === 'React' && tokens[idx + 1]?.value === '.' && tokens[idx + 2]?.type === 'id') {
    name = tokens[idx + 2].value;
    afterIdx = idx + 3;
  } else if (idx > 0 && tokens[idx - 1]?.value === '.') {
    return null;
  }

  if (!HOOK_NAMES.has(name)) return null;

  let cur = afterIdx;
  if (tokens[cur]?.type === 'punc' && tokens[cur].value === '<') {
    let angle = 0;
    let scan = cur;
    let matched = false;
    while (scan < tokens.length && scan < cur + 60) {
      if (tokens[scan].type === 'punc' && tokens[scan].value === '<') angle += 1;
      else if (tokens[scan].type === 'punc' && tokens[scan].value === '>') {
        angle -= 1;
        if (angle === 0) {
          cur = scan + 1;
          matched = true;
          break;
        }
      }
      scan += 1;
    }
    if (!matched) return null;
  }

  if (tokens[cur]?.type === 'punc' && tokens[cur].value === '(') {
    return name;
  }
  return null;
}

function findBlockAfterSignature(tokens, startIdx) {
  let i = startIdx;
  let parenDepth = 0;
  let angleDepth = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (t.type === 'punc') {
      if (t.value === '(') parenDepth += 1;
      else if (t.value === ')') parenDepth = Math.max(0, parenDepth - 1);
      else if (t.value === '<' && parenDepth === 0) angleDepth += 1;
      else if (t.value === '>' && parenDepth === 0 && angleDepth > 0) angleDepth -= 1;
      else if (t.value === '{' && parenDepth === 0 && angleDepth === 0) return i;
      else if (t.value === ';' && parenDepth === 0 && angleDepth === 0) return -1;
    }
    i += 1;
  }
  return -1;
}

export function scanSourceForHookOrder(sourceText, relPath = '<memory>') {
  const tokens = tokenize(String(sourceText || ''));
  const violations = [];
  const topComponents = [];

  let braceDepth = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.type === 'punc' && t.value === '{') {
      braceDepth += 1;
      continue;
    }
    if (t.type === 'punc' && t.value === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      continue;
    }
    if (braceDepth !== 0) continue;

    if (t.type === 'id' && t.value === 'function' && tokens[i + 1]?.type === 'id' && /^[A-Z]/.test(tokens[i + 1].value)) {
      const compName = tokens[i + 1].value;
      const bodyStart = findBlockAfterSignature(tokens, i + 2);
      if (bodyStart !== -1) {
        const bodyEnd = skipBalanced(tokens, bodyStart, '{', '}');
        topComponents.push({ name: compName, bodyStart, bodyEnd });
        i = bodyEnd;
      }
      continue;
    }

    if (t.type === 'id' && t.value === 'const' && tokens[i + 1]?.type === 'id' && /^[A-Z]/.test(tokens[i + 1].value)) {
      const compName = tokens[i + 1].value;
      let j = i + 2;
      while (j < tokens.length && !(tokens[j].type === 'punc' && tokens[j].value === '=')) {
        if (tokens[j].type === 'punc' && tokens[j].value === ';') {
          j = -1;
          break;
        }
        j += 1;
      }
      if (j > 0) {
        let k = j + 1;
        while (k < tokens.length && k < j + 80) {
          if (tokens[k].type === 'arrow' && tokens[k + 1]?.type === 'punc' && tokens[k + 1].value === '{') {
            const bodyStart = k + 1;
            const bodyEnd = skipBalanced(tokens, bodyStart, '{', '}');
            topComponents.push({ name: compName, bodyStart, bodyEnd });
            i = bodyEnd;
            break;
          }
          if (tokens[k].type === 'punc' && tokens[k].value === ';') break;
          k += 1;
        }
      }
    }
  }

  for (const comp of topComponents) {
    let firstEarlyReturnLine = null;
    const scopeStack = [];
    let pendingControlLine = null;
    let pendingSingleStmtControl = false;

    let i = comp.bodyStart + 1;
    while (i < comp.bodyEnd) {
      const t = tokens[i];

      if (t.type === 'id' && t.value === 'function') {
        const bStart = findBlockAfterSignature(tokens, i + 1);
        if (bStart !== -1 && bStart < comp.bodyEnd) {
          i = skipBalanced(tokens, bStart, '{', '}') + 1;
          continue;
        }
      }

      if (t.type === 'arrow') {
        const nextTok = tokens[i + 1];
        if (nextTok?.type === 'punc' && nextTok.value === '{') {
          i = skipBalanced(tokens, i + 1, '{', '}') + 1;
          continue;
        }
        if (nextTok?.type === 'punc' && nextTok.value === '(') {
          i = skipBalanced(tokens, i + 1, '(', ')') + 1;
          continue;
        }
      }

      if (t.type === 'id' && CONTROL_KEYWORDS.has(t.value)) {
        const kw = t.value;
        const kwLine = t.line;
        if (kw === 'if' || kw === 'for' || kw === 'while' || kw === 'switch' || kw === 'catch') {
          if (tokens[i + 1]?.type === 'punc' && tokens[i + 1].value === '(') {
            const condEnd = skipBalanced(tokens, i + 1, '(', ')');
            const afterCond = tokens[condEnd + 1];
            if (afterCond?.type === 'punc' && afterCond.value === '{') {
              pendingControlLine = kwLine;
              i = condEnd + 1;
              continue;
            }
            pendingControlLine = kwLine;
            pendingSingleStmtControl = true;
            i = condEnd + 1;
            continue;
          }
        } else if (tokens[i + 1]?.type === 'punc' && tokens[i + 1].value === '{') {
          pendingControlLine = kwLine;
          i += 1;
          continue;
        }
      }

      if (t.type === 'punc' && t.value === '{') {
        if (pendingControlLine !== null) {
          scopeStack.push({ kind: 'control', line: pendingControlLine });
          pendingControlLine = null;
          pendingSingleStmtControl = false;
        } else {
          scopeStack.push({ kind: 'block', line: t.line });
        }
        i += 1;
        continue;
      }

      if (t.type === 'punc' && t.value === '}') {
        scopeStack.pop();
        i += 1;
        continue;
      }

      if (t.type === 'punc' && t.value === ';') {
        if (pendingSingleStmtControl) {
          pendingSingleStmtControl = false;
          pendingControlLine = null;
        }
        i += 1;
        continue;
      }

      const inControlBranch = pendingSingleStmtControl || scopeStack.some((s) => s.kind === 'control');

      if (t.type === 'id' && t.value === 'return') {
        if (firstEarlyReturnLine === null) {
          firstEarlyReturnLine = t.line;
        }
        if (pendingSingleStmtControl) {
          if (tokens[i + 1]?.type === 'punc' && tokens[i + 1].value === '(') {
            i = skipBalanced(tokens, i + 1, '(', ')') + 1;
            pendingSingleStmtControl = false;
            pendingControlLine = null;
            continue;
          }
        }
        i += 1;
        continue;
      }

      const hookName = isHookCallAt(tokens, i);
      if (hookName) {
        if (inControlBranch) {
          const branchLine = pendingControlLine || scopeStack.find((s) => s.kind === 'control')?.line || t.line;
          violations.push({
            file: relPath,
            line: t.line,
            component: comp.name,
            kind: 'conditional_hook',
            hook: hookName,
            branchLine,
            detail: `${relPath}:${t.line} [${comp.name}] calls ${hookName}() inside control branch (L${branchLine})`,
          });
        } else if (firstEarlyReturnLine !== null) {
          violations.push({
            file: relPath,
            line: t.line,
            component: comp.name,
            kind: 'hook_after_early_return',
            hook: hookName,
            firstEarlyReturnLine,
            detail: `${relPath}:${t.line} [${comp.name}] calls ${hookName}() AFTER early return at L${firstEarlyReturnLine}`,
          });
        }
        if (tokens[i].value === 'React') i += 3;
        else i += 1;
        continue;
      }

      i += 1;
    }
  }

  return violations;
}

export function auditRepoHookOrder(rootDir = REPO_ROOT) {
  const dirs = [
    path.join(rootDir, 'apps', 'pc-admin', 'src'),
    path.join(rootDir, 'apps', 'h5-mobile', 'src'),
  ];
  const files = dirs.flatMap((d) => walkTsFiles(d));
  const violations = [];
  for (const abs of files) {
    const rel = path.relative(rootDir, abs).replace(/\\/g, '/');
    const src = fs.readFileSync(abs, 'utf8');
    violations.push(...scanSourceForHookOrder(src, rel));
  }
  return { scannedFiles: files.length, violations };
}

function runSelfTest() {
  const badAfterReturn = [
    'export function BrokenForm({ mode }: { mode: string }) {',
    '  const [x, setX] = useState(0);',
    '  if (mode === "create") {',
    '    return <div>create</div>;',
    '  }',
    '  const count = useMemo(() => x + 1, [x]);',
    '  return <div>{count}</div>;',
    '}',
  ].join('\n');

  const badSingleLineReturn = [
    'export function BrokenSingleLine({ mode }: { mode: string }) {',
    '  const [x] = useState(0);',
    '  if (mode === "create") return <div>create</div>;',
    '  const count = useMemo(() => x + 1, [x]);',
    '  return <div>{count}</div>;',
    '}',
  ].join('\n');

  const badConditional = [
    'export function BrokenCond({ ok }: { ok: boolean }) {',
    '  if (ok) {',
    '    const [v] = useState(1);',
    '    return <div>{v}</div>;',
    '  }',
    '  return <div />;',
    '}',
  ].join('\n');

  const goodWithNestedCallbacks = [
    'export function CleanForm({ mode }: { mode: string }) {',
    '  const [x, setX] = useState(() => {',
    '    if (mode === "a") return 1;',
    '    return 0;',
    '  });',
    '  const count = useMemo(() => {',
    '    if (x > 0) return x + 1;',
    '    return 0;',
    '  }, [x]);',
    '  useEffect(() => {',
    '    return () => { setX(0); };',
    '  }, []);',
    '  if (mode === "create") {',
    '    return <div>{count}</div>;',
    '  }',
    '  return <div>{count}</div>;',
    '}',
  ].join('\n');

  const r1 = scanSourceForHookOrder(badAfterReturn, 'bad-after-return.tsx');
  const r2 = scanSourceForHookOrder(badSingleLineReturn, 'bad-single-line-return.tsx');
  const r3 = scanSourceForHookOrder(badConditional, 'bad-conditional.tsx');
  const r4 = scanSourceForHookOrder(goodWithNestedCallbacks, 'good-callbacks.tsx');

  if (r1.length !== 1 || r1[0].kind !== 'hook_after_early_return') {
    console.error('FAIL self-test RED-1:', r1);
    process.exit(1);
  }
  if (r2.length !== 1 || r2[0].kind !== 'hook_after_early_return') {
    console.error('FAIL self-test RED-2:', r2);
    process.exit(1);
  }
  if (r3.length !== 1 || r3[0].kind !== 'conditional_hook') {
    console.error('FAIL self-test RED-3:', r3);
    process.exit(1);
  }
  if (r4.length !== 0) {
    console.error('FAIL self-test GREEN:', r4);
    process.exit(1);
  }
  console.log('PASS verify-react-hooks-order --self-test (RED-1=blocked, RED-2=blocked, RED-3=blocked, GREEN=0)');
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
  } else {
    const res = auditRepoHookOrder(REPO_ROOT);
    if (res.violations.length > 0) {
      console.error(`FAIL verify-react-hooks-order (${res.violations.length} violations across ${res.scannedFiles} files)`);
      for (const v of res.violations) {
        console.error(` - ${v.detail}`);
      }
      process.exit(1);
    }
    console.log(`PASS verify-react-hooks-order (0 violations across ${res.scannedFiles} files)`);
  }
}
