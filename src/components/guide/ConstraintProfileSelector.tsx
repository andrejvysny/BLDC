import {
  MANUFACTURING_PROFILES,
  PROFILE_MAP,
} from "@/data/manufacturing-profiles";

interface ConstraintProfileSelectorProps {
  profileId: string;
  onChange: (profileId: string) => void;
}

export function ConstraintProfileSelector({
  profileId,
  onChange,
}: ConstraintProfileSelectorProps) {
  const active = PROFILE_MAP[profileId];

  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-slate-400" htmlFor="constraint-profile">
        Manufacturing Profile
      </label>
      <select
        id="constraint-profile"
        value={profileId}
        onChange={(e) => onChange(e.target.value)}
        className="bg-slate-700 border border-slate-600 text-slate-100 text-sm rounded h-8 px-2 focus:outline-none focus:border-blue-500"
        aria-label="Manufacturing profile"
      >
        {MANUFACTURING_PROFILES.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {active && (
        <p className="text-xs text-slate-500 leading-tight">
          {active.description}
        </p>
      )}
    </div>
  );
}
