import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSeedData, inferFieldTypeFromName } from './lib/compose-seed-compiler.mjs';
import { resolveFieldLabel, hasCjk } from './lib/compose-field-labels.mjs';
import { checkSeedInvariants, detectInstanceDomain } from './lib/instance-domain-checks.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function collectBlueprintFiles(dirs) {
  const files = [];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith('.blueprint.json')) {
        files.push(path.join(dir, entry.name));
      }
    }
  }
  return files.sort();
}

function getBlueprintHint(blueprint, filePath) {
  const domainObj = blueprint && typeof blueprint.domain === 'object' && blueprint.domain ? blueprint.domain : null;
  return [
    path.basename(filePath),
    blueprint && blueprint.slug,
    blueprint && blueprint.id,
    blueprint && blueprint.name,
    typeof (blueprint && blueprint.domain) === 'string' ? blueprint.domain : '',
    domainObj && domainObj.id,
    domainObj && domainObj.key,
    domainObj && domainObj.name
  ].filter(Boolean).join(' ');
}

export function runAllBlueprintsSweep(dirs = [
  path.join(REPO_ROOT, 'overnight-lab', 'blind-tests'),
  path.join(REPO_ROOT, 'blueprints')
]) {
  const startMs = Date.now();
  const files = collectBlueprintFiles(dirs);
  const failures = [];
  const results = [];

  for (const file of files) {
    const rel = path.relative(REPO_ROOT, file);
    const blueprint = JSON.parse(fs.readFileSync(file, 'utf8'));
    const domainKind = detectInstanceDomain(getBlueprintHint(blueprint, file));
    const seedObj = generateSeedData(blueprint);
    const forbiddenTerms = Array.isArray(blueprint && blueprint.forbiddenTerms) ? blueprint.forbiddenTerms : [];
    const smEntities = new Set((Array.isArray(blueprint && blueprint.stateMachines) ? blueprint.stateMachines : []).map((sm) => String(sm && sm.entity || '').trim()));
    const statelessEntities = new Set(
      (Array.isArray(blueprint && blueprint.entities) ? blueprint.entities : [])
        .filter((ent) => {
          const eid = String((ent && (ent.id || ent.name || ent.key)) || '').trim();
          if (!eid || smEntities.has(eid)) return false;
          const declaresStatus = Array.isArray(ent.fields) && ent.fields.some((f) => String(typeof f === 'string' ? f : (f && (f.name || f.id || f.key)) || '').trim().toLowerCase() === 'status');
          if (declaresStatus) return false;
          return ent.kind === 'master' || ent.kind === 'ledger' || ent.immutable === true
            || /(?:ledger|journal|audit_trail|history|snapshot|balance|master|dict|config|template)$/i.test(eid);
        })
        .map((ent) => String((ent && (ent.id || ent.name || ent.key)) || '').trim())
    );
    const errors = checkSeedInvariants(seedObj, domainKind, { forbiddenTerms }).filter((e) => {
      if (!e.startsWith('entity_all_dash_status:')) return true;
      return !statelessEntities.has(e.slice('entity_all_dash_status:'.length));
    });
    for (const ent of Array.isArray(blueprint && blueprint.entities) ? blueprint.entities : []) {
      const eid = String((ent && (ent.id || ent.name || ent.key)) || '').trim();
      for (const fld of Array.isArray(ent && ent.fields) ? ent.fields : []) {
        const fk = typeof fld === 'string' ? fld.trim() : String((fld && (fld.name || fld.id || fld.key)) || '').trim();
        if (!fk) continue;
        const resolved = resolveFieldLabel(fld, fk);
        if (!hasCjk(resolved)) {
          errors.push(`untranslated_field_label:${eid}.${fk}->${resolved}`);
        }
      }
    }
    results.push({ file: rel, domainKind, errorCount: errors.length, errors });
    if (errors.length > 0) {
      failures.push({ file: rel, domainKind, errors });
    }
  }

  return {
    ok: failures.length === 0,
    checked: files.length,
    durationMs: Date.now() - startMs,
    results,
    failures
  };
}

function runSelfTest() {
  const badSeed = {
    agri_product: [{ productName: '不锈钢深沟球轴承', status: '在售' }]
  };
  const redErrors = checkSeedInvariants(badSeed, 'agri');
  const redOk = redErrors.some((e) => e.includes('cross_domain_leak') && e.includes('不锈钢深沟球轴承'));
  const greenSeed = {
    agri_product: [{ productName: '高纯度尿素复合肥 40kg', status: '在售' }]
  };
  const greenErrors = checkSeedInvariants(greenSeed, 'agri');
  const greenOk = greenErrors.length === 0;
  const erpForbiddenErrs = checkSeedInvariants(
    { trade_sku: [{ skuName: '不锈钢深沟球轴承' }] },
    'erp',
    { forbiddenTerms: ['不锈钢深沟球轴承'] }
  );
  const forbiddenOk = erpForbiddenErrs.some((e) => e.includes('forbidden_term_leak') && e.includes('不锈钢深沟球轴承'));
  const insLeakErrs = checkSeedInvariants(
    { progress_billing_request: [{ rejectReason: '属免责条款范围不予赔付' }] },
    'engineering'
  );
  const insOk = insLeakErrs.some((e) => e.includes('insurance_token='));
  const domainOk = detectInstanceDomain('agri-supply-trace 农资供应链采购与产地溯源平台') === 'agri'
    && detectInstanceDomain('engineering-progress-billing-oa 工程总包进度款审批') === 'engineering'
    && detectInstanceDomain('auto-parts-mes-takt 汽车零部件离散制造报工') === 'manufacturing'
    && detectInstanceDomain('wms-wave-picking-cycle 波次拣货与动态盘点') === 'wms'
    && detectInstanceDomain('srm-supplier-portal 供应商协同采购平台') === 'srm'
    && detectInstanceDomain('eam-equipment-maintenance 设备资产与维保') === 'eam'
    && detectInstanceDomain('qms-quality-inspection 质量检验与不合格品处理') === 'qms'
    && detectInstanceDomain('bi-executive-dashboard 经营分析BI看板') === 'bi'
    && detectInstanceDomain('tms-freight-dispatch 运输管理与干线调度') === 'tms'
    && detectInstanceDomain('tms-logistics-dispatch 物流运输调度中心') === 'tms';
  const fieldTypeOk = inferFieldTypeFromName('issuedQty') === 'number'
    && inferFieldTypeFromName('signoffRequiredCount') === 'number'
    && inferFieldTypeFromName('downtimeMinutes') === 'number'
    && inferFieldTypeFromName('unitCost') === 'number'
    && inferFieldTypeFromName('scrapPct') === 'number'
    && inferFieldTypeFromName('taxAmount') === 'number'
    && inferFieldTypeFromName('yieldRate') === 'number'
    && inferFieldTypeFromName('isApproved') === 'boolean'
    && inferFieldTypeFromName('approvalFlag') === 'boolean'
    && inferFieldTypeFromName('isConfirmed') === 'boolean'
    && inferFieldTypeFromName('qcConfirmed') === 'boolean'
    && inferFieldTypeFromName('isAccurate') === 'boolean'
    && inferFieldTypeFromName('hasStorage') === 'boolean'
    && inferFieldTypeFromName('planTime') === 'datetime'
    && inferFieldTypeFromName('versionNo') === 'number'
    && inferFieldTypeFromName('planVersionNo') === 'number';
  const camelFallbackErrs = checkSeedInvariants({ work_center_line: [{ equipmentState: 'equipmentState-01' }] }, 'manufacturing');
  const camelFallbackOk = camelFallbackErrs.some((e) => e.includes('raw_camel_fallback_value') && e.includes('equipmentState-01'));
  const fieldSpecRed = !hasCjk(resolveFieldLabel({ name: 'unmappedCustomXyz' }, 'unmappedCustomXyz'));
  const fieldSpecGreen = hasCjk(resolveFieldLabel({ name: 'unmappedCustomXyz', label: '自定义业务项' }, 'unmappedCustomXyz'));
  const fieldSpecLabelOk = fieldSpecRed && fieldSpecGreen;
  const fakeZhEnumRed = checkSeedInvariants({ visit: [{ visitType: '拜访类型-01' }] }, 'general').some((e) => e.includes('fake_zh_enum_suffix'));
  const placeholderRed = checkSeedInvariants({ order: [{ itemName: '华东业务事项（#01）' }] }, 'general').some((e) => e.includes('generic_placeholder_leak'));
  const serviceDomainOk = detectInstanceDomain('auto-service-shop 汽车快修与美容养护门店系统') === 'general'
    && inferFieldTypeFromName('dosageForm') === 'string'
    && inferFieldTypeFromName('maintenancePackage') === 'string'
    && inferFieldTypeFromName('mileageKm') === 'number'
    && inferFieldTypeFromName('serviceAreaSqm') === 'number'
    && !resolveFieldLabel('plateNumber', 'plateNumber').includes('餐盘')
    && !resolveFieldLabel('intakeCategory', 'intakeCategory').includes('进食');
  const serviceMiniSeed = generateSeedData({
    slug: 'pet-clinic-test',
    name: '宠物医院测试',
    entities: [{ id: 'pet_record', name: '宠物档案', fields: ['species', 'dailyRate', 'visitType'] }]
  });
  const serviceRow = Array.isArray(serviceMiniSeed.pet_record) ? serviceMiniSeed.pet_record[0] : null;
  const serviceSeedOk = Boolean(serviceRow)
    && !String(serviceRow.species || '').includes('500g')
    && Number(serviceRow.dailyRate) >= 50
    && !/-[0-9]{2}$/.test(String(serviceRow.visitType || ''));
  const passed = redOk && greenOk && forbiddenOk && insOk && domainOk && fieldTypeOk && camelFallbackOk && fieldSpecLabelOk && fakeZhEnumRed && placeholderRed && serviceDomainOk && serviceSeedOk;
  console.log(`${passed ? 'PASS' : 'FAIL'} seed-domain-purity self-test (red=${redOk} green=${greenOk} forbidden=${forbiddenOk} ins=${insOk} domain=${domainOk} fieldType=${fieldTypeOk} camelFallback=${camelFallbackOk} fieldSpecLabel=${fieldSpecLabelOk} fakeZhEnumRed=${fakeZhEnumRed} placeholderRed=${placeholderRed} serviceDomain=${serviceDomainOk} serviceSeed=${serviceSeedOk})`);
  process.exit(passed ? 0 : 1);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
  }
  const summary = runAllBlueprintsSweep();
  for (const r of summary.results) {
    if (r.errorCount === 0) {
      console.log(`PASS ${r.file} (domain=${r.domainKind})`);
    } else {
      const sample = r.errors.slice(0, 6).join(' | ');
      const extra = r.errors.length > 6 ? ` | (+${r.errors.length - 6} more)` : '';
      console.log(`FAIL ${r.file} (domain=${r.domainKind}) — ${sample}${extra}`);
    }
  }
  console.log(`SUMMARY checked=${summary.checked} failed=${summary.failures.length} durationMs=${summary.durationMs}`);
  process.exit(summary.ok ? 0 : 1);
}
