import React, { useState, useEffect } from "react";
import { formatCompact } from "@/utils/format-number";

interface SliderInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  decimals?: number;
  hint?: string;
  onChange: (value: number) => void;
}

export function SliderInput({
  label,
  value,
  min,
  max,
  step,
  unit,
  decimals = 1,
  hint,
  onChange,
}: SliderInputProps) {
  const [inputText, setInputText] = useState(value.toFixed(decimals));

  // Keep text in sync when value changes from outside
  useEffect(() => {
    setInputText(value.toFixed(decimals));
  }, [value, decimals]);

  function handleSliderChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = parseFloat(e.target.value);
    onChange(next);
  }

  function handleTextChange(e: React.ChangeEvent<HTMLInputElement>) {
    setInputText(e.target.value);
  }

  function handleTextBlur() {
    const parsed = parseFloat(inputText);
    if (!isNaN(parsed)) {
      const clamped = Math.min(max, Math.max(min, parsed));
      onChange(clamped);
    } else {
      setInputText(value.toFixed(decimals));
    }
  }

  function handleTextKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      (e.target as HTMLInputElement).blur();
    } else if (e.key === "Escape") {
      setInputText(value.toFixed(decimals));
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400">{label}</span>
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={inputText}
            onChange={handleTextChange}
            onBlur={handleTextBlur}
            onKeyDown={handleTextKeyDown}
            className="w-16 text-right text-sm font-mono text-slate-100 bg-slate-700 border border-slate-600 rounded px-1 py-0.5 focus:outline-none focus:border-blue-500"
            aria-label={`${label} value`}
          />
          {unit && (
            <span className="text-xs text-slate-400 w-6 shrink-0">{unit}</span>
          )}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleSliderChange}
        className="w-full"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
      />
      <div className="flex justify-between">
        <span className="text-xs text-slate-500">{formatCompact(min, 2)}</span>
        {hint && <span className="text-xs text-slate-500 italic">{hint}</span>}
        <span className="text-xs text-slate-500">{formatCompact(max, 2)}</span>
      </div>
    </div>
  );
}
