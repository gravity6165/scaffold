export type ConditionOp =
  | 'eq'
  | 'neq'
  | 'in'
  | 'nin'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'exists';

export interface ConditionLeaf {
  field: string;
  op: ConditionOp;
  value?: unknown;
}

export interface ConditionAll {
  all: ConditionExpr[];
}

export interface ConditionAny {
  any: ConditionExpr[];
}

export interface ConditionNot {
  not: ConditionExpr;
}

export type ConditionExpr = ConditionLeaf | ConditionAll | ConditionAny | ConditionNot;

const MAX_CONDITION_DEPTH = 8;
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function readField(context: Record<string, unknown>, path: string): unknown {
  if (!path) {
    return undefined;
  }
  const parts = path.split('.');
  let current: unknown = context;
  for (const part of parts) {
    if (BLOCKED_KEYS.has(part)) {
      return undefined;
    }
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    if (!Object.prototype.hasOwnProperty.call(current, part)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function isConditionAll(expr: ConditionExpr): expr is ConditionAll {
  return 'all' in expr && Array.isArray(expr.all);
}

function isConditionAny(expr: ConditionExpr): expr is ConditionAny {
  return 'any' in expr && Array.isArray(expr.any);
}

function isConditionNot(expr: ConditionExpr): expr is ConditionNot {
  return 'not' in expr && typeof expr.not === 'object' && expr.not !== null;
}

function evaluateLeaf(leaf: ConditionLeaf, context: Record<string, unknown>): boolean {
  const actual = readField(context, leaf.field);
  switch (leaf.op) {
    case 'exists':
      return actual !== undefined && actual !== null && actual !== '';
    case 'eq':
      return actual === leaf.value;
    case 'neq':
      return actual !== leaf.value;
    case 'in':
      return Array.isArray(leaf.value) ? leaf.value.includes(actual) : false;
    case 'nin':
      return Array.isArray(leaf.value) ? !leaf.value.includes(actual) : true;
    case 'gt': {
      const a = toFiniteNumber(actual);
      const b = toFiniteNumber(leaf.value);
      return a !== null && b !== null ? a > b : false;
    }
    case 'gte': {
      const a = toFiniteNumber(actual);
      const b = toFiniteNumber(leaf.value);
      return a !== null && b !== null ? a >= b : false;
    }
    case 'lt': {
      const a = toFiniteNumber(actual);
      const b = toFiniteNumber(leaf.value);
      return a !== null && b !== null ? a < b : false;
    }
    case 'lte': {
      const a = toFiniteNumber(actual);
      const b = toFiniteNumber(leaf.value);
      return a !== null && b !== null ? a <= b : false;
    }
    default:
      return false;
  }
}

export function evaluateCondition(
  expr: ConditionExpr | undefined,
  context: Record<string, unknown>,
  depth = 0
): boolean {
  if (expr === undefined) {
    return true;
  }
  if (depth > MAX_CONDITION_DEPTH) {
    return false;
  }
  if (isConditionAll(expr)) {
    return expr.all.every((item) => evaluateCondition(item, context, depth + 1));
  }
  if (isConditionAny(expr)) {
    return expr.any.some((item) => evaluateCondition(item, context, depth + 1));
  }
  if (isConditionNot(expr)) {
    return !evaluateCondition(expr.not, context, depth + 1);
  }
  return evaluateLeaf(expr, context);
}
