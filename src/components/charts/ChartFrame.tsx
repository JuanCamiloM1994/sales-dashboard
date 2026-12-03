import React, { useEffect, useRef, useState } from 'react';

export function useContainerSize() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 640, height: 320 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.floor(rect.width),
          height: Math.floor(rect.height),
        });
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, width: size.width, height: size.height };
}

export interface TooltipItem {
  label: string;
  value: string;
  color?: string;
}

export interface TooltipState {
  x: number;
  y: number;
  title: string;
  subtitle?: string;
  items: TooltipItem[];
}

export function ChartTooltip({
  tooltip,
  containerWidth,
}: {
  tooltip: TooltipState | null;
  containerWidth: number;
}) {
  if (!tooltip) return null;

  const flipLeft = tooltip.x > containerWidth * 0.65;

  return (
    <div
      className="pointer-events-none absolute z-30 min-w-[170px] max-w-[260px] rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95"
      style={{
        left: flipLeft ? undefined : Math.max(8, tooltip.x + 12),
        right: flipLeft ? Math.max(8, containerWidth - tooltip.x + 12) : undefined,
        top: Math.max(8, tooltip.y - 12),
      }}
    >
      <div className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
        {tooltip.title}
      </div>
      {tooltip.subtitle && (
        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {tooltip.subtitle}
        </div>
      )}
      <div className="mt-1.5 space-y-1 border-t border-slate-100 pt-1.5 dark:border-slate-800">
        {tooltip.items.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
              {item.color && (
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-xs"
                  style={{ backgroundColor: item.color }}
                />
              )}
              <span className="truncate">{item.label}</span>
            </span>
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 shrink-0">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartEmptyNotice({ message }: { message: string }) {
  return (
    <div className="flex h-full min-h-[220px] items-center justify-center text-sm text-slate-500 dark:text-slate-400">
      {message}
    </div>
  );
}

export function niceTicks(minVal: number, maxVal: number, count = 5): number[] {
  if (minVal === maxVal) {
    return minVal === 0 ? [0, 1] : [0, minVal];
  }
  const range = maxVal - minVal;
  const roughStep = range / Math.max(1, count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const residual = roughStep / mag;
  let step: number;
  if (residual <= 1.5) step = 1 * mag;
  else if (residual <= 3) step = 2 * mag;
  else if (residual <= 7) step = 5 * mag;
  else step = 10 * mag;

  const niceMin = Math.floor(minVal / step) * step;
  const niceMax = Math.ceil(maxVal / step) * step;
  const ticks: number[] = [];
  for (let v = niceMin; v <= niceMax + step * 0.001; v += step) {
    ticks.push(Number(v.toFixed(8)));
  }
  return ticks;
}
