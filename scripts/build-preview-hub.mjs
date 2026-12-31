import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDirArg = process.argv[2] || path.join(root, 'dist-hub');
const blindDir = path.join(root, 'overnight-lab', 'blind-tests');

function buildDefaultTourSteps() {
  return [
    {
      id: 'step-1',
      title: '组织与权限总览',
      surface: 'pc',
      dept: 'all',
      role: 'admin',
      route: '/org/'
    },
    {
      id: 'step-2',
      title: '角色配置与菜单过滤',
      surface: 'pc',
      dept: 'all',
      role: 'admin',
      route: '/roles/'
    },
    {
      id: 'step-3',
      title: '一线移动工作台',
      surface: 'h5',
      dept: 'all',
      role: 'staff',
      route: '/'
    },
    {
      id: 'step-4',
      title: '双端同步与审计留痕',
      surface: 'dual',
      dept: 'all',
      role: 'admin',
      route: '/audit/'
    }
  ];
}

function loadTourStepsFromBlueprint(bp) {
  if (Array.isArray(bp?.tourSteps) && bp.tourSteps.length >= 3) {
    return bp.tourSteps.slice(0, 5).map((step, idx) => ({
      id: String(step.id || `step-${idx + 1}`),
      title: String(step.title || `步骤 ${idx + 1}`),
      surface: step.surface === 'h5' || step.surface === 'dual' ? step.surface : 'pc',
      dept: String(step.dept || 'all'),
      role: String(step.role || 'admin'),
      route: String(step.route || '/')
    }));
  }
  const roles = Array.isArray(bp?.roles) ? bp.roles : [];
  const firstRole = typeof roles[0] === 'string' ? roles[0] : roles[0]?.id || 'admin';
  const secondRole = typeof roles[1] === 'string' ? roles[1] : roles[1]?.id || firstRole;
  const depts = Array.isArray(bp?.departments) ? bp.departments : Array.isArray(bp?.org?.departments) ? bp.org.departments : [];
  const firstDept = typeof depts[0] === 'string' ? depts[0] : depts[0]?.id || 'all';
  const firstNav = Array.isArray(bp?.navigation) && bp.navigation[0]?.route ? String(bp.navigation[0].route) : '/';
  const secondNav = Array.isArray(bp?.navigation) && bp.navigation[1]?.route ? String(bp.navigation[1].route) : firstNav;
  return [
    {
      id: 'step-1',
      title: '业务工作台总览',
      surface: 'pc',
      dept: 'all',
      role: firstRole,
      route: firstNav
    },
    {
      id: 'step-2',
      title: '部门范围与协作',
      surface: 'pc',
      dept: firstDept,
      role: secondRole,
      route: secondNav
    },
    {
      id: 'step-3',
      title: '移动端现场处理',
      surface: 'h5',
      dept: firstDept,
      role: secondRole,
      route: '/'
    },
    {
      id: 'step-4',
      title: '双端联动对照',
      surface: 'dual',
      dept: 'all',
      role: firstRole,
      route: firstNav
    }
  ];
}

function loadInstances() {
  const entries = [
    {
      id: 'baseline',
      title: '核心业务基线',
      pcHref: './baseline/',
      h5Href: './baseline/h5/',
      domain: '核心参照',
      tourSteps: buildDefaultTourSteps()
    }
  ];
  if (fs.existsSync(blindDir)) {
    for (const file of fs.readdirSync(blindDir).filter((f) => f.endsWith('.blueprint.json')).sort()) {
      const bp = JSON.parse(fs.readFileSync(path.join(blindDir, file), 'utf8'));
      const slug = bp.id || file.replace(/\.blueprint\.json$/, '');
      entries.push({
        id: slug,
        title: bp.name || bp.shortName || slug,
        mobileTitle: bp.mobileName || bp.shortName || slug,
        pcHref: `./${slug}/`,
        h5Href: `./${slug}/h5/`,
        domain: bp.domain?.industry || '业务实例',
        tourSteps: loadTourStepsFromBlueprint(bp)
      });
    }
  }
  return entries;
}

function escapeJsonForHtml(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function renderHubHtml(items) {
  const dataJson = escapeJsonForHtml(items);
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>双端预览中心</title>
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; height: 100%; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif; background: #f1f5f9; color: #0f172a; }
      body { display: flex; flex-direction: column; overflow: hidden; }
      .topbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; padding: 8px 14px; background: #ffffff; border-bottom: 1px solid #e2e8f0; flex-shrink: 0; }
      .group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .brand { font-size: 13px; font-weight: 600; color: #0f172a; white-space: nowrap; }
      select { height: 28px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 0 8px; font-size: 12px; color: #0f172a; background: #fff; }
      .segmented { display: inline-flex; background: #f1f5f9; padding: 2px; border-radius: 6px; gap: 2px; }
      .segmented button { height: 24px; border: 0; background: transparent; color: #475569; font-size: 12px; padding: 0 10px; border-radius: 4px; cursor: pointer; white-space: nowrap; }
      .segmented button.active { background: #ffffff; color: #1d4ed8; font-weight: 600; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08); }
      .tour-bar { display: flex; align-items: center; gap: 6px; padding: 6px 14px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; overflow-x: auto; flex-shrink: 0; }
      .tour-label { font-size: 12px; font-weight: 600; color: #475569; white-space: nowrap; margin-right: 4px; }
      .step-btn { height: 26px; display: inline-flex; align-items: center; gap: 6px; border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 999px; padding: 0 10px; font-size: 12px; cursor: pointer; white-space: nowrap; }
      .step-btn.active { border-color: #1d4ed8; background: #eff6ff; color: #1d4ed8; font-weight: 600; }
      .step-idx { display: inline-flex; width: 16px; height: 16px; align-items: center; justify-content: center; border-radius: 999px; background: #e2e8f0; color: #334155; font-size: 11px; }
      .step-btn.active .step-idx { background: #1d4ed8; color: #fff; }
      .direct-link { height: 28px; display: inline-flex; align-items: center; text-decoration: none; font-size: 12px; color: #1d4ed8; border: 1px solid #bfdbfe; background: #eff6ff; border-radius: 6px; padding: 0 10px; white-space: nowrap; }
      .stage { flex: 1; display: grid; gap: 8px; padding: 8px; min-height: 0; }
      .stage.mode-pc { grid-template-columns: 1fr; }
      .stage.mode-h5 { grid-template-columns: 1fr; }
      .stage.mode-dual { grid-template-columns: 1.55fr 1fr; }
      .pane { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; }
      .pane.hidden { display: none; }
      .pane-head { display: flex; align-items: center; justify-content: space-between; padding: 4px 10px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 12px; color: #475569; flex-shrink: 0; }
      .pane-head a { color: #1d4ed8; text-decoration: none; font-size: 12px; }
      iframe { flex: 1; width: 100%; height: 100%; border: 0; background: #fff; }
      @media (max-width: 900px) {
        .stage.mode-dual { grid-template-columns: 1fr; grid-template-rows: 1fr 1fr; }
      }
    </style>
  </head>
  <body>
    <header class="topbar">
      <div class="group">
        <span class="brand">双端预览中心</span>
        <select id="instance-select" aria-label="选择实例"></select>
        <div class="segmented" role="tablist" aria-label="切换端形态">
          <button type="button" data-mode="pc" class="active">PC 管理端</button>
          <button type="button" data-mode="h5">移动端 H5</button>
          <button type="button" data-mode="dual">双端对照</button>
        </div>
      </div>
      <div class="group">
        <a id="direct-open" class="direct-link" href="./baseline/" target="_blank" rel="noopener noreferrer">新窗口打开</a>
      </div>
    </header>
    <nav class="tour-bar" aria-label="业务导览">
      <span class="tour-label">业务导览</span>
      <div id="tour-steps" class="group"></div>
    </nav>
    <main id="stage" class="stage mode-pc">
      <section id="pane-pc" class="pane">
        <div class="pane-head">
          <span>PC 管理端</span>
          <a id="open-pc" href="./baseline/" target="_blank" rel="noopener noreferrer">单独打开</a>
        </div>
        <iframe id="frame-pc" title="PC 管理端预览" src="./baseline/"></iframe>
      </section>
      <section id="pane-h5" class="pane hidden">
        <div class="pane-head">
          <span>移动端 H5</span>
          <a id="open-h5" href="./baseline/h5/" target="_blank" rel="noopener noreferrer">单独打开</a>
        </div>
        <iframe id="frame-h5" title="移动端 H5 预览" src="./baseline/h5/"></iframe>
      </section>
    </main>
    <script>
      (function () {
        var instances = ${dataJson};
        var state = {
          instanceId: instances[0] ? instances[0].id : 'baseline',
          mode: 'pc',
          activeStepId: ''
        };

        var selectEl = document.getElementById('instance-select');
        var stageEl = document.getElementById('stage');
        var panePc = document.getElementById('pane-pc');
        var paneH5 = document.getElementById('pane-h5');
        var framePc = document.getElementById('frame-pc');
        var frameH5 = document.getElementById('frame-h5');
        var openPc = document.getElementById('open-pc');
        var openH5 = document.getElementById('open-h5');
        var directOpen = document.getElementById('direct-open');
        var tourStepsEl = document.getElementById('tour-steps');
        var modeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-mode]'));

        function currentInstance() {
          for (var i = 0; i < instances.length; i += 1) {
            if (instances[i].id === state.instanceId) {
              return instances[i];
            }
          }
          return instances[0];
        }

        function appendQuery(baseHref, role, dept) {
          var sep = baseHref.indexOf('?') >= 0 ? '&' : '?';
          var params = [];
          if (role) {
            params.push('role=' + encodeURIComponent(role));
          }
          if (dept) {
            params.push('dept=' + encodeURIComponent(dept));
          }
          return params.length > 0 ? baseHref + sep + params.join('&') : baseHref;
        }

        function joinRoute(baseHref, route) {
          var normalizedBase = baseHref.endsWith('/') ? baseHref.slice(0, -1) : baseHref;
          if (!route || route === '/') {
            return normalizedBase + '/';
          }
          var normalizedRoute = route.startsWith('/') ? route : '/' + route;
          return normalizedBase + normalizedRoute;
        }

        function sendTourMessage(frame, payload) {
          try {
            if (frame && frame.contentWindow) {
              frame.contentWindow.postMessage(payload, window.location.origin);
            }
          } catch (err) {
            void err;
          }
        }

        function syncModeUi() {
          stageEl.className = 'stage mode-' + state.mode;
          panePc.classList.toggle('hidden', state.mode === 'h5');
          paneH5.classList.toggle('hidden', state.mode === 'pc');
          modeButtons.forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-mode') === state.mode);
          });
          var inst = currentInstance();
          if (inst) {
            openPc.href = inst.pcHref;
            openH5.href = inst.h5Href;
            directOpen.href = state.mode === 'h5' ? inst.h5Href : inst.pcHref;
          }
        }

        function loadInstanceFrames(role, dept, route) {
          var inst = currentInstance();
          if (!inst) {
            return;
          }
          var pcTarget = appendQuery(joinRoute(inst.pcHref, route || '/'), role, dept);
          var h5Target = appendQuery(inst.h5Href, role, dept);
          framePc.src = pcTarget;
          frameH5.src = h5Target;
          openPc.href = pcTarget;
          openH5.href = h5Target;
          directOpen.href = state.mode === 'h5' ? h5Target : pcTarget;
        }

        function renderTourSteps() {
          var inst = currentInstance();
          var steps = inst && Array.isArray(inst.tourSteps) ? inst.tourSteps : [];
          tourStepsEl.innerHTML = '';
          steps.forEach(function (step, idx) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'step-btn' + (state.activeStepId === step.id ? ' active' : '');
            var num = document.createElement('span');
            num.className = 'step-idx';
            num.textContent = String(idx + 1);
            var label = document.createElement('span');
            label.textContent = step.title;
            btn.appendChild(num);
            btn.appendChild(label);
            btn.addEventListener('click', function () {
              state.activeStepId = step.id;
              state.mode = step.surface === 'h5' || step.surface === 'dual' ? step.surface : 'pc';
              syncModeUi();
              var payload = {
                type: 'DEMO_TOUR_SYNC',
                role: step.role,
                dept: step.dept,
                route: step.route
              };
              sendTourMessage(framePc, payload);
              sendTourMessage(frameH5, payload);
              loadInstanceFrames(step.role, step.dept, step.surface === 'h5' ? '/' : step.route);
              renderTourSteps();
            });
            tourStepsEl.appendChild(btn);
          });
        }

        instances.forEach(function (inst) {
          var opt = document.createElement('option');
          opt.value = inst.id;
          opt.textContent = inst.title;
          selectEl.appendChild(opt);
        });

        selectEl.addEventListener('change', function () {
          state.instanceId = selectEl.value;
          state.activeStepId = '';
          syncModeUi();
          loadInstanceFrames('', '', '/');
          renderTourSteps();
        });

        modeButtons.forEach(function (btn) {
          btn.addEventListener('click', function () {
            state.mode = btn.getAttribute('data-mode') || 'pc';
            syncModeUi();
          });
        });

        syncModeUi();
        renderTourSteps();
      })();
    </script>
  </body>
</html>
`;
}

const items = loadInstances();
fs.mkdirSync(outDirArg, { recursive: true });
const outFile = path.join(outDirArg, 'index.html');
fs.writeFileSync(outFile, renderHubHtml(items), 'utf8');
console.log(`PREVIEW HUB GENERATED: ${outFile} (${items.length} instances)`);
