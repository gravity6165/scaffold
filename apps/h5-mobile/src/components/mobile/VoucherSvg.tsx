import React from 'react';

interface VoucherSvgProps {
  token: string;
  mode: 'qr' | 'barcode';
}

export function VoucherSvg({ token, mode }: VoucherSvgProps) {
  const seed = token.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  if (mode === 'barcode') {
    const bars = Array.from({ length: 34 }, (_, idx) => {
      const width = ((seed + idx * 7) % 3) + 1;
      const gap = idx % 2 === 0;
      return { x: idx * 6 + 8, width: gap ? width * 1.4 : width, active: (seed + idx * 13) % 5 !== 0 };
    });
    return (
      <div className="flex flex-col items-center rounded-xl border border-m-border bg-m-surface p-4 text-m-primary">
        <svg viewBox="0 0 220 76" className="h-20 w-full max-w-[260px]" role="img" aria-label="凭证条形图形">
          {bars.map((b, i) =>
            b.active ? (
              <rect key={i} x={b.x} y={8} width={b.width} height={54} fill="currentColor" rx={0.5} />
            ) : null
          )}
        </svg>
        <div className="mt-1 font-mono text-13 tracking-widest text-m-secondary tabular-nums">{token}</div>
      </div>
    );
  }

  const cells: Array<{ x: number; y: number }> = [];
  const size = 11;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= size - 3;
      const inBottomLeft = r >= size - 3 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        cells.push({ x: c, y: r });
      } else if ((seed + r * 17 + c * 31) % 2 === 0) {
        cells.push({ x: c, y: r });
      }
    }
  }

  return (
    <div className="flex flex-col items-center rounded-xl border border-m-border bg-m-surface p-4 text-m-primary">
      <svg viewBox="0 0 132 132" className="h-36 w-36" role="img" aria-label="凭证二维图形">
        {cells.map((cell, idx) => (
          <rect
            key={idx}
            x={11 + cell.x * 10}
            y={11 + cell.y * 10}
            width="8.5"
            height="8.5"
            rx="1.5"
            fill="currentColor"
          />
        ))}
      </svg>
      <div className="mt-2 font-mono text-13 tracking-wider text-m-secondary tabular-nums">{token}</div>
    </div>
  );
}
