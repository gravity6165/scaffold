'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ResponsiveChartBoxProps {
  defaultWidth?: number;
  className?: string;
  children: (width: number) => React.ReactNode;
}

export function ResponsiveChartBox({
  defaultWidth = 640,
  className,
  children
}: ResponsiveChartBoxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>(Math.max(240, Math.round(defaultWidth)));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) {
      return;
    }

    const updateWidth = (nextRaw: number) => {
      const next = Math.max(240, Math.round(nextRaw));
      setWidth((prev) => (Math.abs(prev - next) >= 1 ? next : prev));
    };

    const rect = el.getBoundingClientRect();
    if (rect.width > 0) {
      updateWidth(rect.width);
    }

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const measured = entry.contentRect.width;
        if (measured > 0) {
          updateWidth(measured);
        }
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      data-responsive-chart="true"
      className={className ? `w-full ${className}` : 'w-full'}
    >
      {children(width)}
    </div>
  );
}
