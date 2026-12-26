'use client';

import React, { useMemo } from 'react';
import { Button } from './primitives';

export interface VoucherCodeGraphicProps {
  value: string;
  mode?: 'qr' | 'barcode';
  label?: string;
  onScanVerify?: () => void;
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function nextRand(state: number): number {
  let x = state || 123456789;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return x >>> 0;
}

function isInsideFinder(row: number, col: number, originRow: number, originCol: number): boolean {
  return row >= originRow && row < originRow + 7 && col >= originCol && col < originCol + 7;
}

function getFinderValue(row: number, col: number, originRow: number, originCol: number): boolean {
  const r = row - originRow;
  const c = col - originCol;
  if (r === 0 || r === 6 || c === 0 || c === 6) {
    return true;
  }
  if (r >= 2 && r <= 4 && c >= 2 && c <= 4) {
    return true;
  }
  return false;
}

function buildQrMatrix(value: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  let state = hashSeed(value || 'voucher');

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isInsideFinder(r, c, 0, 0)) {
        grid[r][c] = getFinderValue(r, c, 0, 0);
        continue;
      }
      if (isInsideFinder(r, c, 0, size - 7)) {
        grid[r][c] = getFinderValue(r, c, 0, size - 7);
        continue;
      }
      if (isInsideFinder(r, c, size - 7, 0)) {
        grid[r][c] = getFinderValue(r, c, size - 7, 0);
        continue;
      }
      const isSeparator =
        (r === 7 && c <= 7) ||
        (c === 7 && r <= 7) ||
        (r === 7 && c >= size - 8) ||
        (c === size - 8 && r <= 7) ||
        (r === size - 8 && c <= 7) ||
        (c === 7 && r >= size - 8);
      if (isSeparator) {
        grid[r][c] = false;
        continue;
      }
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      state = nextRand(state);
      grid[r][c] = (state & 1) === 1;
    }
  }
  return grid;
}

interface BarSegment {
  x: number;
  w: number;
}

function buildBarcodeBars(value: string): { bars: BarSegment[]; totalWidth: number } {
  const bars: BarSegment[] = [];
  let cursor = 8;
  const pushBar = (w: number, gap: number) => {
    bars.push({ x: cursor, w });
    cursor += w + gap;
  };

  pushBar(2, 1);
  pushBar(1, 2);

  let state = hashSeed(value || 'voucher');
  const count = 42;
  for (let i = 0; i < count; i++) {
    state = nextRand(state + i * 31);
    const w = 1 + (state % 3);
    const gap = 1 + ((state >>> 4) % 2);
    pushBar(w, gap);
  }

  pushBar(2, 1);
  pushBar(1, 1);
  pushBar(2, 8);

  return { bars, totalWidth: cursor };
}

export function VoucherCodeGraphic({
  value,
  mode = 'qr',
  label,
  onScanVerify
}: VoucherCodeGraphicProps) {
  const qrMatrix = useMemo(() => (mode === 'qr' ? buildQrMatrix(value) : []), [mode, value]);
  const barcode = useMemo(() => (mode === 'barcode' ? buildBarcodeBars(value) : null), [mode, value]);

  return (
    <div
      data-slot="voucher-code-graphic"
      className="inline-flex flex-col items-center gap-2.5 rounded-[var(--control-radius)] border border-slate-200 bg-white p-4"
    >
      {mode === 'qr' ? (
        <svg
          width={148}
          height={148}
          viewBox="0 0 25 25"
          role="img"
          aria-label={label || '凭证二维码'}
          className="rounded border border-slate-100 bg-white"
        >
          <rect x={0} y={0} width={25} height={25} fill="#ffffff" />
          {qrMatrix.map((row, r) =>
            row.map((filled, c) =>
              filled ? (
                <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width={1} height={1} fill="#0f172a" />
              ) : null
            )
          )}
        </svg>
      ) : (
        <svg
          width={220}
          height={72}
          viewBox={`0 0 ${barcode ? barcode.totalWidth : 180} 72`}
          role="img"
          aria-label={label || '凭证条形码'}
          className="rounded border border-slate-100 bg-white"
        >
          <rect x={0} y={0} width={barcode ? barcode.totalWidth : 180} height={72} fill="#ffffff" />
          {barcode?.bars.map((bar, idx) => (
            <rect key={idx} x={bar.x} y={8} width={bar.w} height={56} fill="#0f172a" />
          ))}
        </svg>
      )}
      {label && <span className="text-[12px] text-slate-600">{label}</span>}
      {onScanVerify && (
        <Button variant="primary" size="sm" onClick={onScanVerify}>
          模拟扫码确认
        </Button>
      )}
    </div>
  );
}
