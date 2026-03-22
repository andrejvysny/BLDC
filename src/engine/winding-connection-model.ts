import type {
  MotorInputs,
  WindingConnectionModel,
  WindingConnectionNode,
  WindingConnectionPhasePath,
  WindingConnectionSlotSide,
  WindingSlot,
  WindingTermination,
} from "@/types";

const PHASES: Array<"A" | "B" | "C"> = ["A", "B", "C"];

function oppositeDirection(direction: "in" | "out"): "in" | "out" {
  return direction === "in" ? "out" : "in";
}

function toPolarity(direction: "in" | "out"): "+" | "-" {
  return direction === "out" ? "+" : "-";
}

function buildNodes(
  termination: WindingTermination,
): WindingConnectionNode[] {
  if (termination === "delta") {
    return [
      { id: "U", label: "U", kind: "terminal", phase: "A" },
      { id: "V", label: "V", kind: "terminal", phase: "B" },
      { id: "W", label: "W", kind: "terminal", phase: "C" },
    ];
  }

  return [
    { id: "U", label: "U", kind: "terminal", phase: "A" },
    { id: "V", label: "V", kind: "terminal", phase: "B" },
    { id: "W", label: "W", kind: "terminal", phase: "C" },
    { id: "N", label: "N", kind: "junction" },
  ];
}

function getPhaseEndpoints(
  phase: "A" | "B" | "C",
  termination: WindingTermination,
): { startTerminal: string; endTerminal: string } {
  if (termination === "delta") {
    switch (phase) {
      case "A":
        return { startTerminal: "U", endTerminal: "V" };
      case "B":
        return { startTerminal: "V", endTerminal: "W" };
      case "C":
      default:
        return { startTerminal: "W", endTerminal: "U" };
    }
  }

  switch (phase) {
    case "A":
      return { startTerminal: "U", endTerminal: "N" };
    case "B":
      return { startTerminal: "V", endTerminal: "N" };
    case "C":
    default:
      return { startTerminal: "W", endTerminal: "N" };
  }
}

function buildPhasePaths(
  slotSides: WindingConnectionSlotSide[],
  termination: WindingTermination,
): WindingConnectionPhasePath[] {
  return PHASES.map((phase) => {
    const coilIds = Array.from(
      new Set(
        slotSides
      .filter((side) => side.phase === phase)
      .sort((a, b) => a.order - b.order || a.layer - b.layer)
          .map((side) => side.coilId),
      ),
    );
    const { startTerminal, endTerminal } = getPhaseEndpoints(
      phase,
      termination,
    );
    return {
      phase,
      branchLabel: `Phase ${phase}`,
      startTerminal,
      endTerminal,
      coilIds,
    };
  });
}

function buildSingleLayerSlotSides(
  windingLayout: WindingSlot[],
): WindingConnectionSlotSide[] {
  const phaseCounters: Record<"A" | "B" | "C", number> = {
    A: 0,
    B: 0,
    C: 0,
  };

  return windingLayout.map((slot, index) => {
    phaseCounters[slot.phase] += 1;
    return {
      slot: index + 1,
      layer: 1,
      phase: slot.phase,
      direction: slot.direction,
      polarity: toPolarity(slot.direction),
      order: phaseCounters[slot.phase],
      label: `S${index + 1}`,
      coilId: `${slot.phase}${phaseCounters[slot.phase]}`,
    };
  });
}

function buildDoubleLayerSlotSides(
  windingLayout: WindingSlot[],
): WindingConnectionSlotSide[] {
  const slotCount = windingLayout.length;
  const phaseCounters: Record<"A" | "B" | "C", number> = {
    A: 0,
    B: 0,
    C: 0,
  };
  const slotSides: WindingConnectionSlotSide[] = [];

  for (let toothIndex = 0; toothIndex < slotCount; toothIndex += 1) {
    const tooth = windingLayout[toothIndex];
    if (!tooth) continue;
    const nextSlot = ((toothIndex + 1) % slotCount) + 1;
    phaseCounters[tooth.phase] += 1;
    const coilId = `${tooth.phase}${phaseCounters[tooth.phase]}`;

    slotSides.push({
      slot: toothIndex + 1,
      layer: 1,
      phase: tooth.phase,
      direction: tooth.direction,
      polarity: toPolarity(tooth.direction),
      order: phaseCounters[tooth.phase] * 2 - 1,
      label: `T${toothIndex + 1}L`,
      coilId,
    });

    slotSides.push({
      slot: nextSlot,
      layer: 2,
      phase: tooth.phase,
      direction: oppositeDirection(tooth.direction),
      polarity: toPolarity(oppositeDirection(tooth.direction)),
      order: phaseCounters[tooth.phase] * 2,
      label: `T${toothIndex + 1}R`,
      coilId,
    });
  }

  return slotSides.sort((a, b) => {
    const slotDelta = (a.slot ?? 0) - (b.slot ?? 0);
    return slotDelta !== 0 ? slotDelta : a.layer - b.layer;
  });
}

function buildSlotlessModel(
  inputs: MotorInputs,
  termination: WindingTermination,
): WindingConnectionModel {
  const phasePaths = PHASES.map((phase) => {
    const { startTerminal, endTerminal } = getPhaseEndpoints(
      phase,
      termination,
    );
    return {
      phase,
      branchLabel: `Phase ${phase}`,
      startTerminal,
      endTerminal,
      coilIds: [`${phase}1`],
    };
  });

  return {
    supported: true,
    approximate: false,
    topology: inputs.topology,
    termination,
    laneCount: 1,
    slotSides: [],
    phasePaths,
    nodes: buildNodes(termination),
    note: "Slotless topology uses three annular branch windings; slot-by-slot mapping is unavailable.",
  };
}

export function buildWindingConnectionModel(
  inputs: MotorInputs,
  windingLayout: WindingSlot[],
  termination: WindingTermination,
): WindingConnectionModel {
  if (inputs.topology === "slotless") {
    return buildSlotlessModel(inputs, termination);
  }

  if (
    inputs.slotCount <= 0 ||
    windingLayout.length !== inputs.slotCount ||
    (inputs.windingLayers !== 1 && inputs.windingLayers !== 2)
  ) {
    return {
      supported: false,
      approximate: false,
      topology: inputs.topology,
      termination,
      laneCount: 1,
      slotSides: [],
      phasePaths: [],
      nodes: buildNodes(termination),
      note: "Unsupported winding layout for wiring visualization.",
    };
  }

  const slotSides =
    inputs.windingLayers === 2
      ? buildDoubleLayerSlotSides(windingLayout)
      : buildSingleLayerSlotSides(windingLayout);

  return {
    supported: true,
    approximate: inputs.windingLayers === 2,
    topology: inputs.topology,
    termination,
    laneCount: inputs.windingLayers,
    slotSides,
    phasePaths: buildPhasePaths(slotSides, termination),
    nodes: buildNodes(termination),
    note:
      inputs.windingLayers === 2
        ? "Double-layer slot occupancy is reconstructed from adjacent-tooth concentrated coil pairing."
        : undefined,
  };
}
