# Demo Factory Scaffold Evolution Roadmap

> 基于 Overnight Lab 多轮跨行业/跨系统蓝图演练，驱动脚手架从单一标杆域演进为通用企业级双端 Demo 工厂。

## Phase 1：多行业蓝图压测与基线建立
- [x] 建立 `overnight-lab/` 实验台、账本 `ledger.json` 与 12 维缺口池 `gaps-backlog.md`。
- [x] 完成 Round 01：汽车零部件离散制造 MES/QMS（`auto-parts-mes`，报工与节拍异常处置，得分 `5.0 / 10`，详见 `rounds/round-01.md`）。
- [x] 完成 Round 02：工程总包进度款审批与合同变更系统 OA/BPM（`epc-contract-bpm`，多级审批/金额校验/RBAC 守卫，得分 `5.0 / 10`，详见 `rounds/round-02.md`）。
- [x] 完成 Round 03：核心经营 ERP + 跨境贸易多币种订单与库存锁定（`cross-border-erp`，首次一次性构建全通，得分 `6.2 / 10`，详见 `rounds/round-03.md`）。
- [x] 完成 Stage Review 01：覆盖 `3/9` 系统家族，沉淀首次构建率 `0% -> 100%` 与得分 `5.0 -> 6.2` 基线（详见 `reviews/review-01.md`）。
- [x] 完成 Round 04：仓储物流 WMS/TMS + 电商仓配波次拣货与动态库存盘点（`wms-wave-picking`，连续第二轮首次构建全通，得分 `7.8 / 10`，详见 `rounds/round-04.md`）。
- [x] 完成 Round 05：CRM/SRM/OMS 商业管理 — 医疗器械 B2B 经销商授权与临床招投标系统（`medtech-crm-srm`，连续第三轮首次构建全通，得分 `8.3 / 10`，详见 `rounds/round-05.md`）。
- [x] 完成 Round 06：设备资产与维保 EAM/CMMS — 新能源风电与光伏场站设备运维系统（`renewables-eam-cmms`，连续第四轮首次构建全通，得分 `8.5 / 10`，详见 `rounds/round-06.md`）。
- [x] 完成 Stage Review 02（`reviews/review-02.md`）：汇总 Rounds 04–06，覆盖 `6/9` 系统家族，全 6 轮得分 `5.0 -> 5.0 -> 6.2 -> 7.8 -> 8.3 -> 8.5`。
- [x] 完成 Round 07：人力资源与薪酬绩效 HRM — 连锁零售多门店排班考勤与算薪审批系统（`retail-hrm-payroll`，连续第五轮首次构建全通，得分 `8.2 / 10`，推进覆盖至 `7/9` 系统家族，详见 `rounds/round-07.md`）。
- [x] 完成 Round 08：项目与研发管理 PMS/PLM — 智能硬件新产品研发立项与试产评审系统（`hardware-plm-pms`，连续第六轮首次构建全通，得分 `8.4 / 10`，推进覆盖至 `8/9` 系统家族，详见 `rounds/round-08.md`）。
- [x] 完成 Round 09 集团多业态经营分析与 BI 预警督办系统 `enterprise-bi-alerting`，连续第 7 轮零手改首次构建全通，得分 `8.8 / 10`，完成 `9/9` 全系统家族矩阵覆盖收官，详见 `rounds/round-09.md`
- [x] 完成 Stage Review 03 `reviews/review-03.md`，汇总 Rounds 07 至 09 与 `9/9` 全矩阵复盘，全 9 轮得分轨迹 `5.0 -> 5.0 -> 6.2 -> 7.8 -> 8.3 -> 8.5 -> 8.2 -> 8.4 -> 8.8`

## Phase 2 编译器与 Archetype 调度加固
- 修复 `compose-from-blueprint.mjs` 在多原型分发、字段中文映射、`seedDictionary` 消费与跨领域种子池隔离中的缺口。
- 强化 `verify-domain-blueprints.mjs` 对文案预算、状态机可达性与跨端契约的静态门禁。

## Phase 3 双端生成模板与运行时闭环升级
- 针对复杂表单、泳道看板、安灯与审批流程详情页补齐交互与数据联动。
- 完善端到端自动验证与回归基线，`ALL 17 GATES PASSED` 成为每次升级必备门禁。

## Phase 4 深度压测与无人值守闭环迭代
- [x] 完成 Round 10 生物医药与无菌制剂 GMP 放行与冷链监控系统 `biopharma-gmp-release`，连续第 8 轮零手改首次构建全通，得分 `8.5 / 10`，10 轮得分轨迹 `5.0 -> 5.0 -> 6.2 -> 7.8 -> 8.3 -> 8.5 -> 8.2 -> 8.4 -> 8.8 -> 8.5`，根治跨字段算术不变量、温度区间反转、H5 记录级标题与 PC `/dashboard` 全量 RBAC 过滤，详见 `rounds/round-10.md`
- [ ] 待执行 Round 11 深度压测，持续治理通用中性种子标题与五金规格残留、`StepWizard` 负数即时钳制、数值单位格式化输出以及侧边栏品牌与柱状图横轴截断。
- 形成蓝图生成、试编译、缺陷归档、脚手架升级与全量回归的可持续演进流水线。
