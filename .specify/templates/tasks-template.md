# Executable Tasks Template

## 可执行任务清单

每项任务必须与一个可独立验证的文件或断言 1 对 1 绑定，完成一项勾销一项。

### 规范与契约（Wave 0）

- [ ] `T-01` 基于 `.specify/templates/spec-template.md` 填写目标模块 `specs/<feature>/spec.md` 的 6 张必填表 — 验证: `node scripts/verify-spec-sync.mjs` Spec Quality Lint 通过且预期报出 `FORWARD MISS` / `REVERSE ORPHAN`。
- [ ] `T-02` 执行 `node scripts/verify-domain-model.mjs` 完成领域模型防扁平化校验 — 验证: 退出码为 `0`。
- [ ] `T-03` 同步 `contracts/dual-end-contract.json` 菜单分组、子路由与 `kpiMetrics` — 验证: 菜单归属符合 Kingdee 9 分组/5 分类。

### 实现（Wave 1）

- [ ] `T-04` 实现 PC Admin 页面与 `SpecChart` / `shadcn/ui` 原语绑定 — 验证: 无手写 SVG 图表、无代码注释、单表与密度符合 `32px/14px`。
- [ ] `T-05` 实现 H5 Mobile 视图（`shadcn/ui + vaul Drawer + Radix Sheet + useIsMobile`） — 验证: 无禁用库导入、点击热区 `>= 44px`、弹层挂载 `#mobile-overlay-root`。
- [ ] `T-06` 补齐 Normal / Empty / Loading / Error / Reset Data 五态与状态流转 — 验证: 重置数据不丢失主题、亮暗与设备偏好。

### 验收与审计（Wave 2）

- [ ] `T-07` 同步更新 QA 验收清单并运行 `node scripts/verify-spec-sync.mjs --self-test` — 验证: 退出码为 `0`。
- [ ] `T-08` 运行全量门禁 `npm run qa:manifest && npm run verify:self-test && npm run verify` — 验证: 全部通过，无遗留孤儿路由或 QA ID。
- [ ] `T-09` 由无上下文只读审计者对照 `spec.md` 与 `git diff` 逐条核对验收标准 — 验证: 无未记录行为与回归缺陷。
