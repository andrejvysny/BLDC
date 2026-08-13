/**
 * Learn-mode chapter content schema.
 *
 * Chapters are pure data (src/learn/chapters.ts) rendered by LearnView.
 * Each chapter binds prose to ONE live visualization and may apply preset
 * inputs so the visualization always matches what the text describes.
 */
import type { MotorInputs } from "@/types";

/** Which live visualization the chapter displays alongside its prose. */
export type LearnVizType =
  | "cross-section" // parametric 2D cross-section
  | "cross-section-flux" // cross-section with animated flux path overlay
  | "commutation" // animation lab: six-step commutation + rotating field
  | "torque" // animation lab: force arrows on conductors
  | "waveforms" // back-EMF / phase current scope synced to rotor angle
  | "three-d" // 3D anatomy view (orbit, spin)
  | "three-d-explode" // 3D anatomy with exploded assembly emphasized
  | "winding-diagram" // winding connection / star-of-slots diagram
  | "bh-curve" // magnet B-H operating point chart
  | "performance-curves"; // torque/efficiency vs speed charts

export interface LearnCallout {
  kind: "tip" | "warning" | "formula" | "example";
  /** Short title, e.g. "Rule of thumb" */
  title?: string;
  text: string;
}

export interface LearnTryThis {
  /** Instruction shown to the user, e.g. "Drag Air gap from 0.2 to 1.5 mm" */
  text: string;
  /** Input fields this experiment touches (used to spotlight those sliders) */
  fields?: (keyof MotorInputs)[];
  /** Optional one-click values that set up the experiment */
  apply?: Partial<MotorInputs>;
  /** What the learner should observe after the change */
  observe: string;
}

export interface LearnSection {
  heading: string;
  /**
   * Markdown-lite body. Supported: **bold**, *italic*, `code`,
   * bullet lines starting with "- ", and blank-line paragraph breaks.
   * Wrap glossary terms as [[term:air gap]] to render a definition popover.
   */
  body: string;
  callout?: LearnCallout;
  tryThis?: LearnTryThis;
}

export interface LearnChapter {
  id: string;
  /** Short nav label, e.g. "Anatomy" */
  navTitle: string;
  title: string;
  subtitle: string;
  /** Emoji used in the chapter rail */
  icon: string;
  vizType: LearnVizType;
  /**
   * Inputs applied when the chapter opens (merged over current state) so the
   * visualization matches the prose. Keep minimal — only fields that matter.
   */
  presetInputs?: Partial<MotorInputs>;
  sections: LearnSection[];
  /** 1-3 sentence recap shown at the chapter end */
  keyTakeaways: string[];
}

export interface GlossaryEntry {
  term: string;
  definition: string;
}
