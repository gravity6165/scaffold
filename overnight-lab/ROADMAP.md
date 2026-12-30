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
- [x] 完成 Round 11 半导体晶圆良率与特气预警平台 `semiconductor-fab-yield`，根治 `erpSpecs` 跨行业五金串味（`16 -> 0`）并补齐 PC 非负数值即时钳制，详见 `rounds/round-11.md`。
- [x] 完成 Round 12 智慧港口集装箱调度与危品查验平台 `maritime-port-tms`（得分 `9.0 / 10`）与 Stage Review 04 `reviews/review-04.md`（含满 3 轮定期瘦身插件体检）。
- [x] 完成 Round 13 航空机务定检维修与航材适航平台 `aviation-mro-fleet`（得分 `9.1 / 10`），安全删除零引用旧脚本 `scripts/generate-instance-plan.mjs`，详见 `rounds/round-13.md`。
- [x] 完成 Round 14 乳制品牧场原奶溯源与全链品控 ERP 平台 `coldchain-dairy-erp`（得分 `9.2 / 10`），打通双端数值单位后缀格式化（`℃`/`%`/`元`/`万元`）与实机验证，详见 `rounds/round-14.md`。
- [x] 完成 Round 15 智能电网变电站巡检与负荷预警平台 `power-grid-substation-eam`（得分 `9.2 / 10`）与 Stage Review 05 `reviews/review-05.md`（含满 3 轮定期瘦身插件体检），详见 `rounds/round-15.md`。
- [x] 完成 Round 16 城市轨道交通车辆段维保与行车调度平台 `rail-transit-ops-cmms`（得分 `9.3 / 10`），根治主干 `dom:pc:/` 跨时段 React `#418` 水合冲突并恢复 `ALL 26 GATES PASSED`，详见 `rounds/round-16.md`。
- [x] 完成 Round 17 智慧矿山井下安全监测与开采调度平台 `mining-smart-safety-mes`（得分 `9.4 / 10`），升级种子编译器实现首页各实体记录条数自然差异化（`10/13/11/16/12/18/14`），详见 `rounds/round-17.md`。
- [x] 完成 Round 18 三甲医院医疗设备质控与高值耗材 SPD 平台 `hospital-medical-spd-eam`（得分 `9.4 / 10`）与 Stage Review 06 `reviews/review-06.md`（含满 3 轮定期瘦身插件，40/40 脚本零死代码），详见 `rounds/round-18.md`。
- [x] 完成 Round 19 连锁餐饮中央厨房食安与冷链配送平台 `central-kitchen-food-safety`（得分 `9.4 / 10`，连续第 17 轮零手改首次构建全通，核查确认看板 `kanbanNode` 已原生具备 RBAC 快捷流转，`ALL 26 GATES PASSED`），详见 `rounds/round-19.md`。
- [x] 完成 Round 20 跨境电商海外仓关务与退货 RMA 平台 `overseas-warehouse-rma`（得分 `9.5 / 10`，连续第 18 轮零手改首次构建全通，升级 `compose-seed-compiler.mjs` 根治新行业 `*Title` 回退通用办公套话，`ALL 26 GATES PASSED`），详见 `rounds/round-20.md`。
- [x] 完成 Round 21 化工园区危化品储罐安全与环保联控平台 `chemical-park-hazmat-eam`（得分 `9.5 / 10`，连续第 19 轮零手改首次构建全通）与 Stage Review 07 `reviews/review-07.md`（含满 3 轮定期瘦身插件与 `/no-prose` 积压池减法），详见 `rounds/round-21.md`。
- [x] 完成 Round 22 农牧渔业智慧养殖与屠宰冷链溯源平台 `smart-aquaculture-traceability`（得分 `9.5 / 10`，连续第 20 轮零手改首次构建全通，`ALL 26 GATES PASSED`），详见 `rounds/round-22.md`。
- [x] 完成 Round 23 文旅景区票务演艺与客流应急调度平台 `scenic-park-crowd-ops`（得分 `9.5 / 10`，连续第 21 轮零手改首次构建全通，`ALL 26 GATES PASSED`），详见 `rounds/round-23.md`。
- [x] 完成 Round 24 高校大型科研仪器共享与危化试剂管理平台 `university-lab-equip-reagent`（得分 `9.5 / 10`，连续第 22 轮零手改首次构建全通，`ALL 26 GATES PASSED`）与 Stage Review 08 `reviews/review-08.md`（含满 3 轮定期瘦身插件体检），详见 `rounds/round-24.md`。
- [x] 完成 Round 25 水利枢纽大坝安全监测与闸门防汛调度平台 `hydro-dam-flood-dispatch`（得分 `9.5 / 10`，连续第 23 轮零手改首次构建全通，`ALL 26 GATES PASSED`），详见 `rounds/round-25.md`。
- [x] 完成 Round 26 供应链金融保理与动产质押风控审批平台 `supply-chain-factoring-risk`（得分 `9.5 / 10`，连续第 24 轮零手改首次构建全通，`ALL 26 GATES PASSED`），详见 `rounds/round-26.md`。
- [x] 完成 Round 27 大型国际会展场馆搭建与特装安全审批平台 `expo-venue-booth-safety`（得分 `9.5 / 10`，连续第 25 轮零手改首次构建全通，全仓 `30` 份蓝图唯一性里程碑，`ALL 26 GATES PASSED`）与 Stage Review 09 `reviews/review-09.md`（含满 3 轮定期瘦身插件体检），详见 `rounds/round-27.md`。
- [ ] 待执行 Stage 10（Rounds 28–30 + Stage Review 10）：低空经济无人机空域审批、海工船舶试航验收与零碳微网碳足迹压测。
- 形成蓝图生成、试编译、缺陷归档、脚手架升级与全量回归的可持续演进流水线。
