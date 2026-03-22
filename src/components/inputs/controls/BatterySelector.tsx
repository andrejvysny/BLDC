const CELL_VOLTAGE = 3.7;

const CELL_OPTIONS: Array<{ cells: number; label: string }> = [
  { cells: 1, label: "1S" },
  { cells: 2, label: "2S" },
  { cells: 3, label: "3S" },
  { cells: 4, label: "4S" },
  { cells: 6, label: "6S" },
  { cells: 8, label: "8S" },
  { cells: 12, label: "12S" },
];

interface BatterySelectorProps {
  voltage: number;
  onChange: (voltage: number) => void;
}

export function BatterySelector({ voltage, onChange }: BatterySelectorProps) {
  function isActive(cells: number) {
    return Math.abs(voltage - cells * CELL_VOLTAGE) < 0.1;
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-slate-400">Battery</span>
      <div className="flex gap-1 flex-wrap">
        {CELL_OPTIONS.map(({ cells, label }) => (
          <button
            key={cells}
            type="button"
            onClick={() => onChange(cells * CELL_VOLTAGE)}
            className={
              "px-2 py-1 text-xs font-mono rounded border transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 " +
              (isActive(cells)
                ? "bg-blue-600 border-blue-500 text-white"
                : "bg-slate-700 border-slate-600 text-slate-400 hover:text-slate-200 hover:bg-slate-600")
            }
            aria-pressed={isActive(cells)}
            title={`${(cells * CELL_VOLTAGE).toFixed(1)}V`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
