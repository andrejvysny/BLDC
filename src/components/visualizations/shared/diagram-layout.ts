import { useEffect, useRef, useState } from "react";

export type DiagramSize = "compact" | "standard" | "wide";

interface Bounds {
  width: number;
  height: number;
}

interface DiagramLayoutOptions {
  compactWidth?: number;
  wideWidth?: number;
  compactHeight?: number;
  wideAspect?: number;
}

const DEFAULT_BOUNDS: Bounds = {
  width: 0,
  height: 0,
};

export function classifyDiagramSize(
  width: number,
  height: number,
  options: DiagramLayoutOptions = {},
): DiagramSize {
  const {
    compactWidth = 520,
    wideWidth = 860,
    compactHeight = 280,
    wideAspect = 1.75,
  } = options;

  if (width <= compactWidth || height <= compactHeight) {
    return "compact";
  }

  if (width >= wideWidth && width / Math.max(height, 1) >= wideAspect) {
    return "wide";
  }

  return "standard";
}

export function useDiagramLayout(options: DiagramLayoutOptions = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState<Bounds>(DEFAULT_BOUNDS);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const measure = () => {
      const rect = element.getBoundingClientRect();
      setBounds((current) => {
        const width = Math.round(rect.width);
        const height = Math.round(rect.height);

        if (current.width === width && current.height === height) {
          return current;
        }

        return { width, height };
      });
    };

    measure();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => {
        measure();
      });
      observer.observe(element);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [options.compactHeight, options.compactWidth, options.wideAspect, options.wideWidth]);

  const size = classifyDiagramSize(bounds.width, bounds.height, options);
  const labelScale = size === "compact" ? 0.84 : size === "wide" ? 1.06 : 1;
  const strokeScale = size === "compact" ? 0.9 : size === "wide" ? 1.1 : 1;
  const headerHeight = size === "compact" ? 34 : 42;
  const footerHeight = size === "compact" ? 30 : 38;

  return {
    containerRef,
    width: bounds.width,
    height: bounds.height,
    size,
    labelScale,
    strokeScale,
    headerHeight,
    footerHeight,
  };
}

function pushWrappedWord(
  lines: string[],
  word: string,
  maxChars: number,
): void {
  if (word.length <= maxChars) {
    lines.push(word);
    return;
  }

  for (let index = 0; index < word.length; index += maxChars) {
    lines.push(word.slice(index, index + maxChars));
  }
}

export function wrapDiagramText(text: string, maxChars: number): string[] {
  const tokens = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const token of tokens) {
    if (!current) {
      if (token.length > maxChars) {
        pushWrappedWord(lines, token, maxChars);
      } else {
        current = token;
      }
      continue;
    }

    const next = `${current} ${token}`;
    if (next.length <= maxChars) {
      current = next;
      continue;
    }

    lines.push(current);
    if (token.length > maxChars) {
      pushWrappedWord(lines, token, maxChars);
      current = "";
    } else {
      current = token;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

export function fontSize(base: number, scale: number): number {
  return Number((base * scale).toFixed(2));
}
