import { useCallback } from "react";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { computeMotorGeometry2D } from "@/engine/geometry-2d";
import type { DxfPreset } from "@/export/dxf-exporter";

interface Props {
  inputs: MotorInputs;
  derived: MotorDerived;
}

export function DxfExportButton({ inputs, derived }: Props) {
  const handleExport = useCallback(
    async (preset: DxfPreset) => {
      const { exportMotorDxf, downloadDxf } =
        await import("@/export/dxf-exporter");
      const geometry = computeMotorGeometry2D(inputs, derived);
      const dxf = exportMotorDxf(geometry, preset);
      const suffix = preset === "stator_lamination" ? "stator" : "full";
      downloadDxf(
        dxf,
        `motor_${inputs.motorOD}mm_${inputs.slotCount}S${inputs.poleCount}P_${suffix}.dxf`,
      );
    },
    [inputs, derived],
  );

  return (
    <div className="flex gap-1">
      <button
        type="button"
        onClick={() => handleExport("stator_lamination")}
        className="px-2 py-1 text-xs rounded bg-slate-700 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
      >
        Stator DXF
      </button>
      <button
        type="button"
        onClick={() => handleExport("full_cross_section")}
        className="px-2 py-1 text-xs rounded bg-slate-700 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
      >
        Full DXF
      </button>
    </div>
  );
}
