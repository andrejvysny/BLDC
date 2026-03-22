import { useState, useCallback } from "react";

export interface TooltipData {
  title: string;
  rows: Array<{ label: string; value: string }>;
}

export interface SVGTooltipState {
  visible: boolean;
  x: number;
  y: number;
  data: TooltipData | null;
}

const TOOLTIP_W = 200;
const PAD = 6;

export function useTooltip() {
  const [tooltip, setTooltip] = useState<SVGTooltipState>({
    visible: false,
    x: 0,
    y: 0,
    data: null,
  });

  const show = useCallback((e: React.MouseEvent, data: TooltipData) => {
    const svg = (e.target as Element).closest("svg") as SVGSVGElement | null;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();

    // Convert pixel coordinates to viewBox coordinates
    const vb = svg.viewBox.baseVal;
    const vbW = vb.width || 480;
    const vbH = vb.height || 480;
    const scaleX = vbW / rect.width;
    const scaleY = vbH / rect.height;

    const cursorX = (e.clientX - rect.left) * scaleX;
    const cursorY = (e.clientY - rect.top) * scaleY;

    // Position right of cursor; flip left if it would overflow
    let x = cursorX + 12;
    let y = cursorY - 10;

    const tooltipH = 36 + (data.rows.length ?? 0) * 20;
    if (x + TOOLTIP_W > vbW - PAD) x = cursorX - TOOLTIP_W - 12;
    if (y + tooltipH > vbH - PAD) y = vbH - tooltipH - PAD;
    if (x < PAD) x = PAD;
    if (y < PAD) y = PAD;

    setTooltip({ visible: true, x, y, data });
  }, []);

  const hide = useCallback(() => {
    setTooltip((prev) => ({ ...prev, visible: false }));
  }, []);

  return { tooltip, show, hide };
}

export function SVGTooltipOverlay({ tooltip }: { tooltip: SVGTooltipState }) {
  if (!tooltip.visible || !tooltip.data) return null;

  return (
    <foreignObject
      x={tooltip.x}
      y={tooltip.y}
      width={TOOLTIP_W}
      height={36 + (tooltip.data.rows.length ?? 0) * 20}
    >
      <div
        className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 shadow-xl text-xs pointer-events-none"
        style={{ maxWidth: TOOLTIP_W }}
      >
        <div className="font-semibold text-slate-100 mb-1">
          {tooltip.data.title}
        </div>
        {tooltip.data.rows.map((row, i) => (
          <div key={i} className="flex justify-between gap-3">
            <span className="text-slate-400">{row.label}</span>
            <span className="font-mono text-slate-200">{row.value}</span>
          </div>
        ))}
      </div>
    </foreignObject>
  );
}
