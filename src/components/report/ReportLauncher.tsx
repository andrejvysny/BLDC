import { useState, useCallback } from "react";
import { createRoot } from "react-dom/client";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type { ReportConfig } from "@/types/report-types";
import { ReportConfigModal } from "./ReportConfigModal";
import { ManufacturingReport } from "./ManufacturingReport";
import { getPrintStyles } from "./print-styles";

interface Props {
  inputs: MotorInputs;
  derived: MotorDerived;
}

function cloneStyles(target: Document) {
  const source = document;
  // Clone <link> stylesheets
  source.querySelectorAll('link[rel="stylesheet"]').forEach((link) => {
    target.head.appendChild(link.cloneNode(true));
  });
  // Clone <style> tags
  source.querySelectorAll("style").forEach((style) => {
    target.head.appendChild(style.cloneNode(true));
  });
}

export function ReportLauncher({ inputs, derived }: Props) {
  const [modalOpen, setModalOpen] = useState(false);

  const handleGenerate = useCallback(
    (config: ReportConfig) => {
      setModalOpen(false);

      // Must open window synchronously to avoid popup blocker
      const win = window.open("", "_blank");
      if (!win) {
        alert("Popup blocked — please allow popups for this site.");
        return;
      }

      // Set up the new window document
      const doc = win.document;
      doc.title = "BLDC Motor Manufacturing Report";

      // Clone app stylesheets (for Tailwind classes)
      cloneStyles(doc);

      // Inject print-specific styles
      const printStyle = doc.createElement("style");
      printStyle.textContent = getPrintStyles();
      doc.head.appendChild(printStyle);

      // Create root element
      const root = doc.createElement("div");
      root.id = "report-root";
      doc.body.appendChild(root);

      // Set body style for light theme
      doc.body.style.background = "#ffffff";
      doc.body.style.color = "#111827";
      doc.body.style.margin = "0";
      doc.body.style.padding = "20px";

      // Render React tree
      const reactRoot = createRoot(root);
      reactRoot.render(
        <ManufacturingReport
          inputs={inputs}
          derived={derived}
          config={config}
        />,
      );
    },
    [inputs, derived],
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="px-2 py-1 text-xs rounded bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500"
        title="Generate manufacturing report"
      >
        Report
      </button>

      <ReportConfigModal
        isOpen={modalOpen}
        onGenerate={handleGenerate}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
