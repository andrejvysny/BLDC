import React from "react";

interface SectionCardProps {
  title: string;
  children: React.ReactNode;
}

export function SectionCard({ title, children }: SectionCardProps) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-3">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
        {title}
      </h3>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}
