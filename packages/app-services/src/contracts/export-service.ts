import type { ExportBomInput, ExportManufacturingInput, ExportResult } from "@ecu-demo/shared-types";

export interface ExportService {
  exportBom(input: ExportBomInput): Promise<ExportResult>;
  exportManufacturing(input: ExportManufacturingInput): Promise<ExportResult>;
}
