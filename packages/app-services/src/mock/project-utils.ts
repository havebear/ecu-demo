import type { CreateProjectInput, ProjectFile } from "@ecu-demo/shared-types";

export function createMockProjectFile(input: CreateProjectInput): ProjectFile {
  const now = new Date().toISOString();

  return {
    schemaVersion: "0.1.0",
    documentType: "project",
    project: {
      id: `proj_${slugify(input.name)}`,
      name: input.name,
      units: {
        length: "mm",
        grid: 1.27,
      },
      meta: {
        author: input.author,
        createdAt: now,
        updatedAt: now,
      },
      schematics: [
        {
          id: "sch_main",
          name: "Main Schematic",
          pageSize: "A4",
          grid: 1.27,
          components: [],
          wires: [],
          junctions: [],
          labels: [],
        },
      ],
      boards: [
        {
          id: "pcb_main",
          name: "Main Board",
          outline: {
            layer: "Edge.Cuts",
            points: [
              { x: 0, y: 0 },
              { x: 60, y: 0 },
              { x: 60, y: 40 },
              { x: 0, y: 40 },
            ],
          },
          stackup: {
            layers: ["F.Cu", "B.Cu", "F.SilkS", "B.SilkS", "F.Mask", "B.Mask", "Edge.Cuts"],
          },
          components: [],
          tracks: [],
          vias: [],
          zones: [],
          rules: {
            minTrackWidth: 0.2,
            minClearance: 0.2,
            minViaDiameter: 0.45,
            minViaDrill: 0.2,
          },
        },
      ],
      libraryRefs: [
        {
          id: "lib_project_symbols",
          name: "project-symbols",
          type: "symbol",
          source: "project",
        },
        {
          id: "lib_project_footprints",
          name: "project-footprints",
          type: "footprint",
          source: "project",
        },
      ],
      settings: {
        activeSchematicId: "sch_main",
        activeBoardId: "pcb_main",
      },
    },
  };
}

function slugify(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}
