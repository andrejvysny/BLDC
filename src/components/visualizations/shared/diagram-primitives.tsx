import type { ReactNode } from "react";
import { fontSize } from "./diagram-layout";

interface MultilineTextProps {
  x: number;
  y: number;
  lines: string[];
  fill?: string;
  baseFontSize?: number;
  scale?: number;
  fontFamily?: string;
  fontWeight?: string | number;
  textAnchor?: "start" | "middle" | "end";
  lineHeight?: number;
}

export function MultilineText({
  x,
  y,
  lines,
  fill = "#94a3b8",
  baseFontSize = 12,
  scale = 1,
  fontFamily,
  fontWeight,
  textAnchor = "middle",
  lineHeight = 18,
}: MultilineTextProps) {
  const scaledFontSize = fontSize(baseFontSize, scale);
  const scaledLineHeight = lineHeight * scale;

  return (
    <text
      x={x}
      y={y}
      fill={fill}
      fontSize={scaledFontSize}
      fontFamily={fontFamily}
      fontWeight={fontWeight}
      textAnchor={textAnchor}
    >
      {lines.map((line, index) => (
        <tspan
          key={`${line}-${index}`}
          x={x}
          dy={index === 0 ? 0 : scaledLineHeight}
        >
          {line}
        </tspan>
      ))}
    </text>
  );
}

interface DiagramNodeBoxProps {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  lines: string[];
  scale?: number;
  titleColor?: string;
  stroke?: string;
  fill?: string;
  accent?: string;
  children?: ReactNode;
}

export function DiagramNodeBox({
  x,
  y,
  width,
  height,
  title,
  lines,
  scale = 1,
  titleColor = "#e2e8f0",
  stroke = "#475569",
  fill = "#1e293b",
  accent,
  children,
}: DiagramNodeBoxProps) {
  const radius = 14 * scale;
  const topLineY = y + 24 * scale;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={radius}
        fill={fill}
        stroke={stroke}
        strokeWidth={2 * scale}
      />
      {accent ? (
        <rect
          x={x + 3 * scale}
          y={y + 3 * scale}
          width={width - 6 * scale}
          height={height - 6 * scale}
          rx={Math.max(radius - 3 * scale, 8)}
          fill="none"
          stroke={accent}
          strokeOpacity="0.25"
          strokeWidth={1.5 * scale}
        />
      ) : null}
      <MultilineText
        x={x + width / 2}
        y={topLineY}
        lines={[title]}
        fill={titleColor}
        baseFontSize={16}
        scale={scale}
        fontWeight="700"
      />
      <MultilineText
        x={x + width / 2}
        y={y + 50 * scale}
        lines={lines}
        fill="#a8b5ca"
        baseFontSize={13}
        scale={scale}
        fontFamily="monospace"
        lineHeight={20}
      />
      {children}
    </g>
  );
}

interface DiagramTerminalProps {
  x: number;
  y: number;
  label: string;
  scale?: number;
  accent?: string;
}

export function DiagramTerminal({
  x,
  y,
  label,
  scale = 1,
  accent = "#94a3b8",
}: DiagramTerminalProps) {
  const radius = 12 * scale;

  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={radius}
        fill="#0f172a"
        stroke={accent}
        strokeWidth={2 * scale}
      />
      <text
        x={x}
        y={y + 4 * scale}
        textAnchor="middle"
        fill="#e2e8f0"
        fontSize={fontSize(12, scale)}
        fontWeight="700"
      >
        {label}
      </text>
    </g>
  );
}

interface DiagramArrowProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  scale?: number;
  markerId: string;
}

export function DiagramArrow({
  x1,
  y1,
  x2,
  y2,
  color = "#3b82f6",
  scale = 1,
  markerId,
}: DiagramArrowProps) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={color}
      strokeWidth={2.5 * scale}
      markerEnd={`url(#${markerId})`}
    />
  );
}
