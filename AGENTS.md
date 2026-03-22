# Repository Guidelines

## Project Structure & Module Organization
This repository is currently documentation-first. The top-level sources of truth are:

- `BLDC_MOTOR_SIMULATOR_SPEC.md` for product and physics requirements
- `Research_BLDC.md` for engineering background and formulas
- `Plan.md` for the current implementation plan and target file layout

When code is scaffolded, follow the structure defined in `Plan.md`: application code in `src/`, typed domain models in `src/types/`, constant tables in `src/data/`, calculation logic in `src/engine/` and `src/engine/steps/`, UI in `src/components/`, and automated checks in `tests/engine/`.

## Build, Test, and Development Commands
No executable app is committed yet, so there is no live build or test command in the current snapshot. The planned stack is Vite + React 18 + TypeScript + Vitest. After scaffolding, contributors should keep to the standard workflow:

- `npm install` to install dependencies
- `npm run dev` to start the local Vite dev server
- `npm run build` to produce a production bundle
- `npm run test` to run Vitest suites

If you introduce new tooling, update `Plan.md` in the same change.

## Coding Style & Naming Conventions
Prefer TypeScript strict mode, pure calculation functions, and small React function components. Use 2-space indentation. Use `PascalCase` for components, `camelCase` for functions and variables, and descriptive kebab-case filenames for engine steps such as `step04-flux.ts`. Keep units explicit in code and docs (`mm`, `V`, `RPM/V`, `T`). For Markdown edits, keep sections short and avoid duplicating formulas across files without noting the canonical source.

## Testing Guidelines
Use Vitest for engine and regression coverage. Place tests in `tests/engine/` and name them `*.test.ts`, for example `compute-all.test.ts`. Any change to formulas, presets, or constraints should add at least one deterministic numeric regression case tied back to the relevant section in `Plan.md` or `Research_BLDC.md`.

## Commit & Pull Request Guidelines
This workspace snapshot does not include Git history, so no local commit convention can be inferred. Use short, imperative, scoped messages such as `docs: clarify Carter coefficient assumptions` or `feat(engine): add winding-layout solver`. Pull requests should cite the affected spec or plan sections, summarize user-visible impact, and include screenshots or chart output for UI and visualization changes.
