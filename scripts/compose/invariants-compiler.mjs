export function compileInvariantRules(blueprint) {
  const raw = Array.isArray(blueprint && blueprint.invariantRules) ? blueprint.invariantRules : [];
  const compiled = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const type = String(item.type || '').trim();
    const id = String(item.id || `inv_${i}`).trim();
    if (type === 'prerequisite_line_cleared') {
      compiled.push({
        id,
        type,
        sourceEntity: String(item.sourceEntity || '').trim(),
        triggerActions: Array.isArray(item.triggerActions)
          ? item.triggerActions.map((a) => String(a || '').trim()).filter(Boolean)
          : [],
        parentFkField: String(item.parentFkField || '').trim(),
        targetLineTypeField: String(item.targetLineTypeField || 'lineType').trim(),
        targetLineTypeValue: String(item.targetLineTypeValue || '').trim(),
        siblingEntity: String(item.siblingEntity || '').trim(),
        siblingParentFkField: String(item.siblingParentFkField || item.parentFkField || '').trim(),
        siblingLineTypeField: String(item.siblingLineTypeField || 'lineType').trim(),
        prerequisiteLineTypeValue: String(item.prerequisiteLineTypeValue || '').trim(),
        remainingAmountField: String(item.remainingAmountField || 'unpaidAmount').trim(),
        clearedStatus: String(item.clearedStatus || 'settled').trim()
      });
    } else if (type === 'line_loss_allocation') {
      compiled.push({
        id,
        type,
        targetLineType: String(item.targetLineType || '').trim(),
        protectedLineType: String(item.protectedLineType || '').trim(),
        lineTypeField: String(item.lineTypeField || 'lineType').trim(),
        amountField: String(item.amountField || 'netAmount').trim(),
        unpaidField: String(item.unpaidField || 'unpaidAmount').trim(),
        deductionField: String(item.deductionField || 'lossDeductionAmount').trim()
      });
    } else if (type === 'maintenance_window_exemption') {
      compiled.push({
        id,
        type,
        assetEntity: String(item.assetEntity || '').trim(),
        exemptStatus: String(item.exemptStatus || 'under_maintenance').trim(),
        statusField: String(item.statusField || 'status').trim(),
        windowStartField: String(item.windowStartField || 'maintenanceWindowStart').trim(),
        windowEndField: String(item.windowEndField || 'maintenanceWindowEnd').trim(),
        overdueEscalationPriority: String(item.overdueEscalationPriority || 'P0').trim()
      });
    }
  }
  return compiled;
}

export function emitStoreInvariantLines(compiledRules) {
  return [
    `export type CompiledInvariantRule = Record<string, unknown>;`,
    `export const INVARIANT_RULES: CompiledInvariantRule[] = ${JSON.stringify(compiledRules, null, 2)};`,
    'export function applyLineLossAllocation(lines: Record<string, unknown>[], lossAmount: number, ruleId?: string): Record<string, unknown>[] {',
    '  const delta = Number(lossAmount);',
    '  const safeDelta = Number.isFinite(delta) && delta > 0 ? delta : 0;',
    '  const rule = INVARIANT_RULES.find((r) => r.type === "line_loss_allocation" && (!ruleId || r.id === ruleId));',
    '  const lineTypeField = String((rule && rule.lineTypeField) || "lineType");',
    '  const targetLineType = String((rule && rule.targetLineType) || "");',
    '  const protectedLineType = String((rule && rule.protectedLineType) || "");',
    '  const amountField = String((rule && rule.amountField) || "netAmount");',
    '  const unpaidField = String((rule && rule.unpaidField) || "unpaidAmount");',
    '  const deductionField = String((rule && rule.deductionField) || "lossDeductionAmount");',
    '  return lines.map((line) => {',
    '    const clone: Record<string, unknown> = JSON.parse(JSON.stringify(line));',
    '    const lt = String(clone[lineTypeField] || "");',
    '    if (protectedLineType && lt === protectedLineType) return clone;',
    '    if (targetLineType && lt === targetLineType && safeDelta > 0) {',
    '      const baseAmt = Number(clone[amountField] ?? 0);',
    '      const prevDed = Number(clone[deductionField] ?? 0);',
    '      const nextAmt = Number(Math.max(0, baseAmt - safeDelta).toFixed(2));',
    '      clone[deductionField] = Number((prevDed + safeDelta).toFixed(2));',
    '      clone[amountField] = nextAmt;',
    '      if (typeof clone[unpaidField] === "number") {',
    '        clone[unpaidField] = Number(Math.max(0, Number(clone[unpaidField]) - safeDelta).toFixed(2));',
    '      }',
    '    }',
    '    return clone;',
    '  });',
    '}',
    'export function evaluateDeadlineExemption(assetRecord: Record<string, unknown>, eventTimeIso: string, ruleId?: string): { exempted: boolean; overdueCountDelta: number; escalatedPriority: string | null } {',
    '  const rule = INVARIANT_RULES.find((r) => r.type === "maintenance_window_exemption" && (!ruleId || r.id === ruleId));',
    '  const statusField = String((rule && rule.statusField) || "status");',
    '  const exemptStatus = String((rule && rule.exemptStatus) || "under_maintenance");',
    '  const windowStartField = String((rule && rule.windowStartField) || "maintenanceWindowStart");',
    '  const windowEndField = String((rule && rule.windowEndField) || "maintenanceWindowEnd");',
    '  const escalatedPriority = String((rule && rule.overdueEscalationPriority) || "P0");',
    '  if (String(assetRecord[statusField] || "") !== exemptStatus) {',
    '    return { exempted: false, overdueCountDelta: 1, escalatedPriority: null };',
    '  }',
    '  const eventMs = Date.parse(String(eventTimeIso || ""));',
    '  const startMs = Date.parse(String(assetRecord[windowStartField] || ""));',
    '  const endMs = Date.parse(String(assetRecord[windowEndField] || ""));',
    '  if (Number.isFinite(eventMs) && Number.isFinite(startMs) && Number.isFinite(endMs)) {',
    '    if (eventMs >= startMs && eventMs <= endMs) {',
    '      return { exempted: true, overdueCountDelta: 0, escalatedPriority: null };',
    '    }',
    '    if (eventMs > endMs) {',
    '      return { exempted: false, overdueCountDelta: 1, escalatedPriority };',
    '    }',
    '  }',
    '  return { exempted: true, overdueCountDelta: 0, escalatedPriority: null };',
    '}'
  ];
}
