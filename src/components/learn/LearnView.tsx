/**
 * LearnView — guided beginner journey.
 *
 * Chapter rail (left) → prose (center) → live visualization (right).
 * Every chapter drives the SAME engine state as Design mode, so anything the
 * learner changes here carries over — and "Try this" cards apply real inputs.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch } from "react";
import type { MotorInputs, MotorDerived, InputConstraints } from "@/types";
import type { InputAction } from "@/types/input-action";
import { LEARN_CHAPTERS, GLOSSARY } from "@/learn/chapters";
import type {
  LearnChapter,
  LearnSection,
  LearnTryThis,
} from "@/learn/chapter-types";
import { MotorCrossSection } from "@/components/visualizations/MotorCrossSection";
import { Motor3DView } from "@/components/three";
import { AnimationLab } from "@/components/animations/AnimationLab";
import { WindingConnectionDiagram } from "@/components/visualizations/WindingConnectionDiagram";
import { BHCurve } from "@/components/visualizations/BHCurve";
import { PerformanceCurves } from "@/components/visualizations/PerformanceCurves";
import { SliderInput } from "@/components/inputs/controls/SliderInput";
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  AlertTriangle,
  Sigma,
  FlaskConical,
  Check,
  Sparkles,
} from "lucide-react";

const VISITED_KEY = "bldc-learn-visited-v1";

/* ------------------------------------------------------------------ */
/* Markdown-lite renderer with glossary popovers                        */
/* ------------------------------------------------------------------ */

const glossaryMap = new Map(
  GLOSSARY.map((g) => [g.term.toLowerCase(), g.definition]),
);

function renderInline(text: string, keyBase: string): React.ReactNode[] {
  // Tokenize: [[term:x]], **bold**, *italic*, `code`
  const pattern =
    /\[\[term:([^\]]+)\]\]|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      const def = glossaryMap.get(m[1].toLowerCase());
      out.push(
        <span
          key={`${keyBase}-${k++}`}
          className="cursor-help border-b border-dotted border-cyan-500/70 text-cyan-300"
          title={def ?? m[1]}
        >
          {m[1]}
        </span>,
      );
    } else if (m[2] !== undefined) {
      out.push(
        <strong key={`${keyBase}-${k++}`} className="text-slate-100">
          {m[2]}
        </strong>,
      );
    } else if (m[3] !== undefined) {
      out.push(
        <em key={`${keyBase}-${k++}`}>{m[3]}</em>,
      );
    } else if (m[4] !== undefined) {
      out.push(
        <code
          key={`${keyBase}-${k++}`}
          className="rounded bg-slate-800 px-1 py-0.5 text-[0.85em] text-amber-300"
        >
          {m[4]}
        </code>,
      );
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function MarkdownLite({ body }: { body: string }) {
  const blocks = body.split(/\n\s*\n/);
  return (
    <>
      {blocks.map((block, bi) => {
        const lines = block.split("\n");
        const isList = lines.every((l) => l.trim().startsWith("- "));
        if (isList) {
          return (
            <ul key={bi} className="my-2 space-y-1 pl-1">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-2 text-sm text-slate-300">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-cyan-500" />
                  <span>{renderInline(l.trim().slice(2), `${bi}-${li}`)}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bi} className="my-2 text-sm leading-relaxed text-slate-300">
            {renderInline(block.replace(/\n/g, " "), `${bi}`)}
          </p>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Callouts and Try-this cards                                          */
/* ------------------------------------------------------------------ */

const CALLOUT_STYLES = {
  tip: {
    border: "border-emerald-500/40",
    bg: "bg-emerald-500/10",
    icon: <Lightbulb size={14} className="text-emerald-400" />,
    defaultTitle: "Tip",
  },
  warning: {
    border: "border-amber-500/40",
    bg: "bg-amber-500/10",
    icon: <AlertTriangle size={14} className="text-amber-400" />,
    defaultTitle: "Watch out",
  },
  formula: {
    border: "border-sky-500/40",
    bg: "bg-sky-500/10",
    icon: <Sigma size={14} className="text-sky-400" />,
    defaultTitle: "The math",
  },
  example: {
    border: "border-purple-500/40",
    bg: "bg-purple-500/10",
    icon: <Sparkles size={14} className="text-purple-400" />,
    defaultTitle: "Example",
  },
} as const;

function TryThisCard({
  tryThis,
  dispatch,
}: {
  tryThis: LearnTryThis;
  dispatch: Dispatch<InputAction>;
}) {
  const [applied, setApplied] = useState(false);
  return (
    <div className="my-3 rounded-lg border border-cyan-500/40 bg-cyan-500/10 p-3">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-cyan-300">
        <FlaskConical size={14} />
        Try this
      </div>
      <p className="mt-1.5 text-sm text-slate-200">
        {renderInline(tryThis.text, "tt")}
      </p>
      {tryThis.apply && (
        <button
          type="button"
          onClick={() => {
            dispatch({ type: "LOAD_PRESET", preset: tryThis.apply! });
            setApplied(true);
            setTimeout(() => setApplied(false), 1800);
          }}
          className="mt-2 flex items-center gap-1.5 rounded-md bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-cyan-500"
        >
          {applied ? <Check size={13} /> : <FlaskConical size={13} />}
          {applied ? "Applied — watch the motor!" : "Set it up for me"}
        </button>
      )}
      <p className="mt-2 text-xs text-slate-400">
        <span className="font-semibold text-slate-300">Watch for:</span>{" "}
        {renderInline(tryThis.observe, "obs")}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter viz panel                                                    */
/* ------------------------------------------------------------------ */

function ChapterViz({
  chapter,
  inputs,
  derived,
}: {
  chapter: LearnChapter;
  inputs: MotorInputs;
  derived: MotorDerived;
}) {
  const [explode, setExplode] = useState(
    chapter.vizType === "three-d-explode" ? 0.55 : 0,
  );
  const [opFraction, setOpFraction] = useState(0.75);

  useEffect(() => {
    setExplode(chapter.vizType === "three-d-explode" ? 0.55 : 0);
  }, [chapter.id, chapter.vizType]);

  switch (chapter.vizType) {
    case "three-d":
    case "three-d-explode":
      return (
        <div className="space-y-2">
          <div className="aspect-square w-full rounded-lg border border-slate-800 bg-slate-950/70">
            <Motor3DView
              inputs={inputs}
              derived={derived}
              spinning={chapter.vizType === "three-d"}
              explode={explode}
              showLabels
              className="h-full w-full"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="text-slate-400 shrink-0">Explode</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={explode}
              onChange={(e) => setExplode(Number(e.target.value))}
              className="w-full accent-cyan-500"
              aria-label="Exploded assembly"
            />
          </label>
          <p className="text-[11px] text-slate-500">
            drag to orbit · scroll to zoom · slide to pull the motor apart
          </p>
        </div>
      );
    case "commutation":
      return (
        <AnimationLab
          inputs={inputs}
          derived={derived}
          compact
          initialLayers={{ glow: true, vectors: true, flux: false, forces: false }}
        />
      );
    case "torque":
      return (
        <AnimationLab
          inputs={inputs}
          derived={derived}
          compact
          initialLayers={{ glow: true, vectors: false, forces: true, flux: false }}
        />
      );
    case "waveforms":
      return (
        <AnimationLab
          inputs={inputs}
          derived={derived}
          compact
          initialLayers={{ glow: true, vectors: true, forces: false, flux: false }}
        />
      );
    case "cross-section-flux":
      return (
        <AnimationLab
          inputs={inputs}
          derived={derived}
          compact
          lockLayers
          initialLayers={{
            glow: false,
            vectors: false,
            forces: false,
            flux: true,
            gapField: true,
          }}
        />
      );
    case "winding-diagram":
      return (
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <WindingConnectionDiagram derived={derived} />
        </div>
      );
    case "bh-curve":
      return (
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <BHCurve inputs={inputs} derived={derived} />
        </div>
      );
    case "performance-curves":
      return (
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <PerformanceCurves
            inputs={inputs}
            derived={derived}
            operatingSpeedFraction={opFraction}
            onOperatingPointChange={setOpFraction}
            chartHeight={230}
          />
        </div>
      );
    case "cross-section":
    default:
      return (
        <div className="aspect-square w-full rounded-lg border border-slate-800 bg-slate-950/70">
          <MotorCrossSection inputs={inputs} derived={derived} />
        </div>
      );
  }
}

/* ------------------------------------------------------------------ */
/* Chapter spotlight sliders                                            */
/* ------------------------------------------------------------------ */

const SLIDER_META: Partial<
  Record<keyof MotorInputs, { label: string; unit: string }>
> = {
  motorOD: { label: "Motor OD", unit: "mm" },
  stackLength: { label: "Stack Length", unit: "mm" },
  airGap: { label: "Air Gap", unit: "mm" },
  magnetThickness: { label: "Magnet Thickness", unit: "mm" },
  magnetEmbrace: { label: "Magnet Embrace", unit: "" },
  targetKv: { label: "Target Kv", unit: "rpm/V" },
  supplyVoltage: { label: "Supply Voltage", unit: "V" },
  windingThickness: { label: "Winding Thickness", unit: "mm" },
  bellThickness: { label: "Bell / Housing", unit: "mm" },
};

function SpotlightSliders({
  chapter,
  inputs,
  constraints,
  dispatch,
}: {
  chapter: LearnChapter;
  inputs: MotorInputs;
  constraints: InputConstraints;
  dispatch: Dispatch<InputAction>;
}) {
  const fields = useMemo(() => {
    const set = new Set<keyof MotorInputs>();
    for (const s of chapter.sections) {
      for (const f of s.tryThis?.fields ?? []) set.add(f);
    }
    return [...set].filter(
      (f) =>
        f in SLIDER_META &&
        typeof inputs[f] === "number" &&
        f in constraints,
    );
  }, [chapter, inputs, constraints]);

  if (fields.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-2">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        This chapter's controls
      </p>
      {fields.map((f) => {
        const meta = SLIDER_META[f]!;
        const range = constraints[f as keyof InputConstraints];
        return (
          <SliderInput
            key={f}
            label={meta.label}
            unit={meta.unit}
            value={inputs[f] as number}
            min={range.min}
            max={range.max}
            step={range.step}
            onChange={(value) =>
              dispatch({ type: "SET_FIELD", field: f, value })
            }
          />
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main view                                                            */
/* ------------------------------------------------------------------ */

interface LearnViewProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  constraints: InputConstraints;
  dispatch: Dispatch<InputAction>;
  onGoToDesign: () => void;
}

export function LearnView({
  inputs,
  derived,
  constraints,
  dispatch,
  onGoToDesign,
}: LearnViewProps) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [visited, setVisited] = useState<Set<string>>(() => {
    try {
      return new Set(
        JSON.parse(localStorage.getItem(VISITED_KEY) ?? "[]") as string[],
      );
    } catch {
      return new Set();
    }
  });
  const contentRef = useRef<HTMLDivElement>(null);

  const chapter = LEARN_CHAPTERS[chapterIdx] ?? LEARN_CHAPTERS[0]!;

  // Apply chapter preset inputs + mark visited on chapter change
  useEffect(() => {
    if (chapter.presetInputs) {
      dispatch({ type: "LOAD_PRESET", preset: chapter.presetInputs });
    }
    setVisited((v) => {
      if (v.has(chapter.id)) return v;
      const next = new Set(v).add(chapter.id);
      try {
        localStorage.setItem(VISITED_KEY, JSON.stringify([...next]));
      } catch {
        /* ignore */
      }
      return next;
    });
    contentRef.current?.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter.id]);

  const progress = Math.round((visited.size / LEARN_CHAPTERS.length) * 100);
  const isLast = chapterIdx === LEARN_CHAPTERS.length - 1;

  return (
    <div className="mx-auto max-w-[1920px] px-4 py-4">
      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1.15fr)_minmax(0,1fr)] items-start">
        {/* Chapter rail */}
        <nav
          className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 lg:sticky lg:top-4"
          aria-label="Chapters"
        >
          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold uppercase tracking-wider">
              Chapters
            </span>
            <span>{progress}%</span>
          </div>
          <div className="mb-3 h-1 w-full rounded-full bg-slate-800">
            <div
              className="h-1 rounded-full bg-cyan-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <ol className="space-y-0.5">
            {LEARN_CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setChapterIdx(i)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                    i === chapterIdx
                      ? "bg-cyan-600/20 text-cyan-200 border border-cyan-500/40"
                      : "text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent"
                  }`}
                  aria-current={i === chapterIdx ? "step" : undefined}
                >
                  <span className="text-sm">{c.icon}</span>
                  <span className="flex-1 truncate">{c.navTitle}</span>
                  {visited.has(c.id) && i !== chapterIdx && (
                    <Check size={12} className="text-emerald-500 shrink-0" />
                  )}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {/* Chapter content */}
        <article
          ref={contentRef}
          className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
            Chapter {chapterIdx + 1} of {LEARN_CHAPTERS.length}
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-100">
            {chapter.icon} {chapter.title}
          </h2>
          <p className="mt-1 text-sm text-slate-400">{chapter.subtitle}</p>

          <div className="mt-4 space-y-5">
            {chapter.sections.map((section: LearnSection, si) => (
              <section key={si}>
                <h3 className="text-sm font-semibold text-slate-200">
                  {section.heading}
                </h3>
                <MarkdownLite body={section.body} />
                {section.callout && (
                  <div
                    className={`my-3 rounded-lg border p-3 ${CALLOUT_STYLES[section.callout.kind].border} ${CALLOUT_STYLES[section.callout.kind].bg}`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                      {CALLOUT_STYLES[section.callout.kind].icon}
                      {section.callout.title ??
                        CALLOUT_STYLES[section.callout.kind].defaultTitle}
                    </div>
                    <p className="mt-1 text-sm text-slate-300">
                      {renderInline(section.callout.text, `co-${si}`)}
                    </p>
                  </div>
                )}
                {section.tryThis && (
                  <TryThisCard tryThis={section.tryThis} dispatch={dispatch} />
                )}
              </section>
            ))}
          </div>

          {/* Takeaways */}
          <div className="mt-6 rounded-lg border border-slate-700 bg-slate-800/60 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Key takeaways
            </p>
            <ul className="mt-1.5 space-y-1">
              {chapter.keyTakeaways.map((t, i) => (
                <li key={i} className="flex gap-2 text-sm text-slate-300">
                  <Check size={14} className="mt-0.5 shrink-0 text-emerald-400" />
                  <span>{renderInline(t, `kt-${i}`)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Nav */}
          <div className="mt-5 flex items-center justify-between">
            <button
              type="button"
              disabled={chapterIdx === 0}
              onClick={() => setChapterIdx((i) => Math.max(0, i - 1))}
              className="flex items-center gap-1 rounded-md bg-slate-800 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronLeft size={14} />
              Previous
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={onGoToDesign}
                className="flex items-center gap-1 rounded-md bg-cyan-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-cyan-500"
              >
                Open Design mode
                <ChevronRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setChapterIdx((i) =>
                    Math.min(LEARN_CHAPTERS.length - 1, i + 1),
                  )
                }
                className="flex items-center gap-1 rounded-md bg-cyan-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-cyan-500"
              >
                Next chapter
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        </article>

        {/* Live viz */}
        <div className="space-y-3 lg:sticky lg:top-4">
          <ChapterViz chapter={chapter} inputs={inputs} derived={derived} />
          <SpotlightSliders
            chapter={chapter}
            inputs={inputs}
            constraints={constraints}
            dispatch={dispatch}
          />
        </div>
      </div>
    </div>
  );
}
