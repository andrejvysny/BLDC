export interface ConstraintRange {
  min: number;
  max: number;
  step: number;
}

export interface InputConstraints {
  motorOD: ConstraintRange;
  targetKv: ConstraintRange;
  supplyVoltage: ConstraintRange;
  magnetThickness: ConstraintRange;
  magnetEmbrace: ConstraintRange;
  airGap: ConstraintRange;
  stackLength: ConstraintRange;
  bellThickness: ConstraintRange;
  slotOpeningWidth: ConstraintRange;
  windingThickness: ConstraintRange;
  currentDensity: ConstraintRange;
  ambientTemp: ConstraintRange;
  operatingTemp: ConstraintRange;
  wireDiameterOverride: ConstraintRange;
  statorCenterBoreOD: ConstraintRange;
  slotDepthOverride: ConstraintRange;
  toothWidthOverride: ConstraintRange;
  statorYokeOverride: ConstraintRange;
  rotorYokeOverride: ConstraintRange;
  slotIsthmusHeightOverride: ConstraintRange;
  slotWedgeHeightOverride: ConstraintRange;
  slotBottomFilletRadius: ConstraintRange;
  rotorODOverride: ConstraintRange;
}
