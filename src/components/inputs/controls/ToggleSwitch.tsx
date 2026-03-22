interface ToggleOption {
  value: string;
  label: string;
}

interface ToggleSwitchProps {
  options: ToggleOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export function ToggleSwitch({
  options,
  value,
  onChange,
  label,
}: ToggleSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      {label && (
        <span className="text-xs text-slate-400 shrink-0">{label}</span>
      )}
      <div
        className="flex rounded overflow-hidden border border-slate-600"
        role="group"
        aria-label={label}
      >
        {options.map((opt) => {
          const isActive = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={
                "px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 " +
                (isActive
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-400 hover:text-slate-200 hover:bg-slate-600")
              }
              aria-pressed={isActive}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
