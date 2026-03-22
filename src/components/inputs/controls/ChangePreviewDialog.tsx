import { useEffect, useRef } from "react";

interface ChangeEntry {
  label: string;
  before: string;
  after: string;
  delta?: string;
}

interface ChangePreviewDialogProps {
  isOpen: boolean;
  title: string;
  changes: ChangeEntry[];
  onApply: () => void;
  onCancel: () => void;
}

// Heuristic: positive delta numbers are green, negative are red, rest neutral
function classifyDelta(
  delta: string | undefined,
): "positive" | "negative" | "neutral" {
  if (!delta) return "neutral";
  const num = parseFloat(delta.replace(/[^0-9.\-+]/g, ""));
  if (!isNaN(num) && num > 0) return "positive";
  if (!isNaN(num) && num < 0) return "negative";
  return "neutral";
}

export function ChangePreviewDialog({
  isOpen,
  title,
  changes,
  onApply,
  onCancel,
}: ChangePreviewDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const applyBtnRef = useRef<HTMLButtonElement>(null);

  // Trap focus inside modal and focus apply button on open
  useEffect(() => {
    if (isOpen) {
      applyBtnRef.current?.focus();
    }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        className="bg-slate-800 border border-slate-600 rounded-lg shadow-xl w-full max-w-md mx-4 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-700">
          <h2
            id="change-preview-title"
            className="text-sm font-semibold text-slate-100"
          >
            {title}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Review changes before applying
          </p>
        </div>

        {/* Changes table */}
        <div className="overflow-y-auto max-h-72 px-4 py-2">
          {changes.length === 0 ? (
            <p className="text-xs text-slate-500 py-2 text-center">
              No changes
            </p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-500 border-b border-slate-700">
                  <th className="text-left py-1.5 font-medium">Parameter</th>
                  <th className="text-right py-1.5 font-medium">Before</th>
                  <th className="text-right py-1.5 font-medium">After</th>
                  <th className="text-right py-1.5 font-medium">Delta</th>
                </tr>
              </thead>
              <tbody>
                {changes.map((row, i) => {
                  const sentiment = classifyDelta(row.delta);
                  return (
                    <tr
                      key={i}
                      className="border-b border-slate-700/50 last:border-0"
                    >
                      <td className="py-1.5 text-slate-300 font-medium">
                        {row.label}
                      </td>
                      <td className="py-1.5 text-right font-mono text-slate-400">
                        {row.before}
                      </td>
                      <td className="py-1.5 text-right font-mono text-slate-100">
                        {row.after}
                      </td>
                      <td
                        className={
                          "py-1.5 text-right font-mono " +
                          (sentiment === "positive"
                            ? "text-emerald-400"
                            : sentiment === "negative"
                              ? "text-red-400"
                              : "text-slate-500")
                        }
                      >
                        {row.delta ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Actions */}
        <div className="px-4 py-3 border-t border-slate-700 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 text-xs rounded bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors focus:outline-none focus:ring-1 focus:ring-slate-500"
          >
            Cancel
          </button>
          <button
            ref={applyBtnRef}
            type="button"
            onClick={onApply}
            className="px-3 py-1.5 text-xs rounded bg-blue-600 text-white hover:bg-blue-500 transition-colors focus:outline-none focus:ring-1 focus:ring-blue-400"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
