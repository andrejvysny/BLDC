interface PrintResultRowProps {
  label: string;
  value: string;
  unit?: string;
}

export function PrintResultRow({ label, value, unit }: PrintResultRowProps) {
  return (
    <div className="result-row">
      <span className="result-label">{label}</span>
      <span className="result-value">
        {value}
        {unit && <span className="result-unit">{unit}</span>}
      </span>
    </div>
  );
}
