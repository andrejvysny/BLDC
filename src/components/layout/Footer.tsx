interface FooterProps {
  inputs: { slotCount: number; poleCount: number };
  derived: { windingFactor: number; LCM_cogging: number };
}

export function Footer({ inputs, derived }: FooterProps) {
  const { slotCount, poleCount } = inputs;
  const { windingFactor, LCM_cogging } = derived;

  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 bg-slate-800 px-4 py-2 text-xs text-slate-500">
      <span>BLDC Simulator v0.1</span>
      <span>
        {slotCount}S/{poleCount}P &bull; k<sub>w</sub> ={" "}
        {windingFactor.toFixed(3)} &bull; LCM = {LCM_cogging}
      </span>
      <span>Phase 4</span>
    </footer>
  );
}
