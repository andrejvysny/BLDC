import { useState } from "react";
import type { ReportConfig, ReportSections } from "@/types/report-types";
import { DEFAULT_REPORT_CONFIG } from "@/types/report-types";

interface Props {
  isOpen: boolean;
  onGenerate: (config: ReportConfig) => void;
  onClose: () => void;
}

interface SectionToggle {
  key: keyof ReportSections;
  label: string;
}

const SECTION_TOGGLES: SectionToggle[] = [
  { key: "designInputs", label: "Design Input Parameters" },
  { key: "designSpecs", label: "Design Specs & Geometry" },
  { key: "electromagnetic", label: "Electromagnetic Analysis" },
  { key: "performance", label: "Performance & Losses" },
  { key: "termination", label: "Termination Analysis" },
  { key: "bom", label: "Bill of Materials" },
  { key: "warnings", label: "Warnings & Design Notes" },
];

export function ReportConfigModal({ isOpen, onGenerate, onClose }: Props) {
  const [config, setConfig] = useState<ReportConfig>(DEFAULT_REPORT_CONFIG);

  if (!isOpen) return null;

  function toggleSection(key: keyof ReportSections) {
    setConfig((prev) => ({
      ...prev,
      sections: { ...prev.sections, [key]: !prev.sections[key] },
    }));
  }

  function updateBranding(field: string, value: string) {
    setConfig((prev) => ({
      ...prev,
      branding: { ...prev.branding, [field]: value },
    }));
  }

  function handleGenerate() {
    onGenerate(config);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onClose}
      role="dialog"
      aria-label="Report configuration"
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-slate-700 px-5 py-3">
          <h2 className="text-base font-semibold text-slate-100">
            Generate Manufacturing Report
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Select sections and fill in branding details
          </p>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-4 space-y-5">
          {/* Section toggles */}
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Report Sections
            </h3>
            <div className="space-y-1.5">
              {SECTION_TOGGLES.map(({ key, label }) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-200 hover:text-white"
                >
                  <input
                    type="checkbox"
                    checked={config.sections[key]}
                    onChange={() => toggleSection(key)}
                    className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-700 text-blue-500 focus:ring-blue-500"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          {/* Termination mode */}
          {config.sections.termination && (
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Termination Display
              </h3>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-200">
                  <input
                    type="radio"
                    name="terminationMode"
                    checked={config.terminationMode === "active-only"}
                    onChange={() =>
                      setConfig((p) => ({
                        ...p,
                        terminationMode: "active-only",
                      }))
                    }
                    className="h-3.5 w-3.5 border-slate-600 bg-slate-700 text-blue-500"
                  />
                  Active termination only
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-200">
                  <input
                    type="radio"
                    name="terminationMode"
                    checked={config.terminationMode === "side-by-side"}
                    onChange={() =>
                      setConfig((p) => ({
                        ...p,
                        terminationMode: "side-by-side",
                      }))
                    }
                    className="h-3.5 w-3.5 border-slate-600 bg-slate-700 text-blue-500"
                  />
                  Wye vs Delta side-by-side
                </label>
              </div>
            </div>
          )}

          {/* Branding fields */}
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Report Branding
            </h3>
            <div className="space-y-2">
              {[
                {
                  field: "companyName",
                  label: "Company name",
                  placeholder: "Acme Motors",
                },
                {
                  field: "projectName",
                  label: "Project name",
                  placeholder: "Drone v3 Motor",
                },
                {
                  field: "designerName",
                  label: "Designer",
                  placeholder: "John Doe",
                },
                {
                  field: "revisionNumber",
                  label: "Revision",
                  placeholder: "1.0",
                },
              ].map(({ field, label, placeholder }) => (
                <div key={field}>
                  <label className="block text-xs text-slate-400 mb-0.5">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={
                      config.branding[field as keyof typeof config.branding]
                    }
                    onChange={(e) => updateBranding(field, e.target.value)}
                    placeholder={placeholder}
                    className="w-full rounded border border-slate-600 bg-slate-700 px-2.5 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer buttons */}
        <div className="flex justify-end gap-2 border-t border-slate-700 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded px-4 py-1.5 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            className="rounded bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-500 transition-colors"
          >
            Generate Report
          </button>
        </div>
      </div>
    </div>
  );
}
