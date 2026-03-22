import type { ReactNode } from "react";

interface ResultsSectionProps {
  title?: string;
  description?: string;
  variant?: "card" | "plain" | "inline";
  children: ReactNode;
}

export function ResultsSection({
  title,
  description,
  variant = "card",
  children,
}: ResultsSectionProps) {
  const titleBlock = title ? (
    <div className="space-y-1">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        {title}
      </h3>
      {description ? (
        <p className="text-xs text-slate-500">{description}</p>
      ) : null}
    </div>
  ) : null;

  if (variant === "inline") {
    return (
      <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-2">
        {titleBlock}
        <div className="grid grid-cols-2 gap-x-6 gap-y-0.5 lg:grid-cols-3 xl:grid-cols-4">
          {children}
        </div>
      </section>
    );
  }

  const content = (
    <>
      {titleBlock}
      <div className="space-y-1.5">{children}</div>
    </>
  );

  if (variant === "plain") {
    return <section className="space-y-2.5">{content}</section>;
  }

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-3 shadow-sm">
      {content}
    </section>
  );
}
