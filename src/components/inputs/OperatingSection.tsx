import type { MotorInputs } from "@/types/motor-inputs";
import type { InputConstraints } from "@/types/constraints";
import type { InputAction } from "@/types/input-action";
import { SliderInput } from "./controls/SliderInput";
import { SectionCard } from "./controls/SectionCard";
import { BatterySelector } from "./controls/BatterySelector";

interface InputSectionProps {
  inputs: MotorInputs;
  constraints: InputConstraints;
  dispatch: React.Dispatch<InputAction>;
  compact?: boolean;
}

function lipoLabel(voltage: number): string {
  return `${Math.round(voltage / 3.7)}S LiPo`;
}

export function OperatingSection({
  inputs,
  constraints,
  dispatch,
  compact = false,
}: InputSectionProps) {
  const batteryControl = (
    <BatterySelector
      voltage={inputs.supplyVoltage}
      onChange={(value) =>
        dispatch({ type: "SET_FIELD", field: "supplyVoltage", value })
      }
    />
  );

  const supplyVoltageControl = (
    <div>
      <SliderInput
        label="Supply Voltage"
        unit="V"
        value={inputs.supplyVoltage}
        min={constraints.supplyVoltage.min}
        max={constraints.supplyVoltage.max}
        step={constraints.supplyVoltage.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "supplyVoltage", value })
        }
      />
      <span className="mt-0.5 block text-right text-xs text-zinc-500">
        {lipoLabel(inputs.supplyVoltage)}
      </span>
    </div>
  );

  const currentDensityControl = (
    <SliderInput
      label="Current Density"
      unit="A/mm²"
      value={inputs.currentDensity}
      min={constraints.currentDensity.min}
      max={constraints.currentDensity.max}
      step={constraints.currentDensity.step}
      onChange={(value) =>
        dispatch({ type: "SET_FIELD", field: "currentDensity", value })
      }
    />
  );

  const ambientTempControl = (
    <SliderInput
      label="Ambient Temperature"
      unit="°C"
      value={inputs.ambientTemp}
      min={constraints.ambientTemp.min}
      max={constraints.ambientTemp.max}
      step={constraints.ambientTemp.step}
      onChange={(value) =>
        dispatch({ type: "SET_FIELD", field: "ambientTemp", value })
      }
    />
  );

  const operatingTempControl = (
    <SliderInput
      label="Operating Temperature"
      unit="°C"
      value={inputs.operatingTemp}
      min={constraints.operatingTemp.min}
      max={constraints.operatingTemp.max}
      step={constraints.operatingTemp.step}
      onChange={(value) =>
        dispatch({ type: "SET_FIELD", field: "operatingTemp", value })
      }
    />
  );

  const content = (
    <>
      {batteryControl}
      {supplyVoltageControl}
      {currentDensityControl}
      {ambientTempControl}
      {operatingTempControl}
    </>
  );

  if (compact) {
    return (
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="space-y-4">
            {batteryControl}
            {supplyVoltageControl}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="space-y-4">
            {currentDensityControl}
            {ambientTempControl}
            {operatingTempControl}
          </div>
        </div>
      </div>
    );
  }

  return <SectionCard title="OPERATING CONDITIONS">{content}</SectionCard>;
}
