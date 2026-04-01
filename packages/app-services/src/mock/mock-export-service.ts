import type { ExportService } from "../contracts/export-service";
import type { ExportBomInput, ExportManufacturingInput, ExportResult } from "@ecu-demo/shared-types";

export class MockExportService implements ExportService {
  public async exportBom(input: ExportBomInput): Promise<ExportResult> {
    const schematic = input.project.project.schematics[0];

    if (!schematic || schematic.components.length === 0) {
      return {
        success: false,
        files: [],
        warnings: [],
        errors: ["Cannot export BOM because the project has no schematic components."],
      };
    }

    const warnings = schematic.components
      .filter((component) => !component.fields.PartNumber)
      .map((component) => `${component.reference} is missing PartNumber.`);

    return {
      success: true,
      files: [`${input.outputDir}/${input.project.project.name}-bom.csv`],
      warnings,
      errors: [],
    };
  }

  public async exportManufacturing(input: ExportManufacturingInput): Promise<ExportResult> {
    const board = input.project.project.boards.find((item) => item.id === input.boardId);

    if (!board) {
      return {
        success: false,
        files: [],
        warnings: [],
        errors: [`Board not found: ${input.boardId}`],
      };
    }

    if (board.outline.points.length < 3) {
      return {
        success: false,
        files: [],
        warnings: [],
        errors: ["Cannot export manufacturing files because the board outline is invalid."],
      };
    }

    const baseName = input.project.project.name;

    return {
      success: true,
      files: [
        `${input.outputDir}/gerber/${baseName}-F_Cu.gbr`,
        `${input.outputDir}/gerber/${baseName}-B_Cu.gbr`,
        `${input.outputDir}/gerber/${baseName}-Edge_Cuts.gbr`,
        `${input.outputDir}/drill/${baseName}.drl`,
        `${input.outputDir}/assembly/${baseName}-pos.csv`,
      ],
      warnings: [],
      errors: [],
    };
  }
}
