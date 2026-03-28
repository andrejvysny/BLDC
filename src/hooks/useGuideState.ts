import { useState, useCallback } from "react";
import type { MotorInputs } from "@/types";
import type { MotorDerived } from "@/types/motor-derived";
import type {
  GuideSnapshot,
  GuideParamKey,
  RadarConfig,
  OutputMetricKey,
} from "@/types/guide-types";
import {
  loadGuideSnapshots,
  saveGuideSnapshot,
  deleteGuideSnapshot,
} from "@/state/guide-snapshot-storage";

export interface GuideState {
  snapshots: GuideSnapshot[];
  overlayIds: string[];
  constraintProfileId: string;
  radarConfig: RadarConfig;
  highlightedParam: GuideParamKey | null;
  selectedSensitivityParam: GuideParamKey;
}

const DEFAULT_RADAR_AXES: OutputMetricKey[] = [
  "efficiency_pct",
  "maxTorque_Nm",
  "kvLlRpmPerV",
  "Km",
  "phaseResistance_Ohm",
  "coggingTorque_Nm",
];

export function useGuideState() {
  const [snapshots, setSnapshots] = useState<GuideSnapshot[]>(() =>
    loadGuideSnapshots(),
  );
  const [overlayIds, setOverlayIds] = useState<string[]>([]);
  const [constraintProfileId, setConstraintProfileId] =
    useState("professional-cnc");
  const [radarConfig, setRadarConfig] = useState<RadarConfig>({
    selectedAxes: DEFAULT_RADAR_AXES,
  });
  const [highlightedParam, setHighlightedParam] =
    useState<GuideParamKey | null>(null);
  const [selectedSensitivityParam, setSelectedSensitivityParam] =
    useState<GuideParamKey>("motorOD");

  const addSnapshot = useCallback(
    (name: string, inputs: MotorInputs, derived: MotorDerived) => {
      const snap = saveGuideSnapshot(name, inputs, derived);
      setSnapshots((prev) => [...prev, snap]);
    },
    [],
  );

  const removeSnapshot = useCallback((id: string) => {
    deleteGuideSnapshot(id);
    setSnapshots((prev) => prev.filter((s) => s.id !== id));
    setOverlayIds((prev) => prev.filter((oid) => oid !== id));
  }, []);

  const toggleOverlay = useCallback((id: string) => {
    setOverlayIds((prev) => {
      if (prev.includes(id)) return prev.filter((oid) => oid !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  }, []);

  const updateRadarAxes = useCallback((axes: OutputMetricKey[]) => {
    if (axes.length >= 4 && axes.length <= 8) {
      setRadarConfig({ selectedAxes: axes });
    }
  }, []);

  return {
    snapshots,
    overlayIds,
    constraintProfileId,
    radarConfig,
    highlightedParam,
    selectedSensitivityParam,
    addSnapshot,
    removeSnapshot,
    toggleOverlay,
    setConstraintProfileId,
    updateRadarAxes,
    setHighlightedParam,
    setSelectedSensitivityParam,
  };
}
