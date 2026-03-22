export interface ReportSections {
  designInputs: boolean;
  designSpecs: boolean;
  electromagnetic: boolean;
  performance: boolean;
  termination: boolean;
  bom: boolean;
  warnings: boolean;
}

export interface ReportBranding {
  companyName: string;
  projectName: string;
  designerName: string;
  revisionNumber: string;
}

export interface ReportConfig {
  sections: ReportSections;
  terminationMode: "active-only" | "side-by-side";
  branding: ReportBranding;
}

export interface BOMItem {
  category:
    | "magnetics"
    | "winding"
    | "stator"
    | "rotor"
    | "mechanical"
    | "other";
  partName: string;
  specification: string;
  quantity: number | string;
  unit: string;
  weight_g: number | null;
  notes: string;
}

export const DEFAULT_REPORT_CONFIG: ReportConfig = {
  sections: {
    designInputs: true,
    designSpecs: true,
    electromagnetic: true,
    performance: true,
    termination: true,
    bom: true,
    warnings: true,
  },
  terminationMode: "active-only",
  branding: {
    companyName: "",
    projectName: "",
    designerName: "",
    revisionNumber: "",
  },
};
