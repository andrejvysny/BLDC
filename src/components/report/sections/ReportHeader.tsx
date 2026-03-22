import type { MotorInputs } from "@/types/motor-inputs";
import type { ReportBranding } from "@/types/report-types";

interface ReportHeaderProps {
  inputs: MotorInputs;
  branding: ReportBranding;
}

export function ReportHeader({ inputs, branding }: ReportHeaderProps) {
  const designation = `${inputs.slotCount}S${inputs.poleCount}P ${inputs.topology === "slotted" ? "Slotted" : "Slotless"} Outrunner`;
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeStr = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <header className="report-header" style={{ marginBottom: 24 }}>
      {/* Top line: company + revision */}
      {(branding.companyName || branding.revisionNumber) && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 4,
            fontSize: 11,
            color: "#6b7280",
          }}
        >
          <span>{branding.companyName}</span>
          {branding.revisionNumber && (
            <span>Rev. {branding.revisionNumber}</span>
          )}
        </div>
      )}

      {/* Title */}
      <h1
        style={{
          fontSize: 22,
          fontWeight: 800,
          color: "#111827",
          margin: "0 0 4px 0",
          lineHeight: 1.2,
        }}
      >
        BLDC Motor Manufacturing Report
      </h1>

      {/* Motor designation */}
      <p
        style={{
          fontSize: 14,
          color: "#2563eb",
          fontWeight: 600,
          margin: "0 0 8px 0",
        }}
      >
        {designation} — OD {inputs.motorOD} mm × {inputs.stackLength} mm stack
      </p>

      {/* Metadata grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 8,
          fontSize: 11,
          color: "#4b5563",
          borderTop: "1px solid #e5e7eb",
          paddingTop: 8,
        }}
      >
        {branding.projectName && (
          <div>
            <span style={{ color: "#9ca3af" }}>Project: </span>
            {branding.projectName}
          </div>
        )}
        {branding.designerName && (
          <div>
            <span style={{ color: "#9ca3af" }}>Designer: </span>
            {branding.designerName}
          </div>
        )}
        <div>
          <span style={{ color: "#9ca3af" }}>Generated: </span>
          {dateStr} {timeStr}
        </div>
      </div>

      {/* Bottom border */}
      <div
        style={{
          marginTop: 12,
          borderBottom: "3px solid #2563eb",
        }}
      />
    </header>
  );
}
