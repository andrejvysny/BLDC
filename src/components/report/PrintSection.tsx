import type { ReactNode } from "react";

interface PrintSectionProps {
  title: string;
  children: ReactNode;
}

export function PrintSection({ title, children }: PrintSectionProps) {
  return (
    <section className="report-section">
      <h2 className="section-title">{title}</h2>
      {children}
    </section>
  );
}

interface PrintSubsectionProps {
  title: string;
  children: ReactNode;
}

export function PrintSubsection({ title, children }: PrintSubsectionProps) {
  return (
    <div>
      <h3 className="subsection-title">{title}</h3>
      {children}
    </div>
  );
}
