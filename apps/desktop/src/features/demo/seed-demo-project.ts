import type { ProjectFile } from "@ecu-demo/shared-types";

export function seedDemoProject(project: ProjectFile): ProjectFile {
  const nextProject = structuredClone(project);
  const schematic = nextProject.project.schematics[0];
  const board = nextProject.project.boards[0];

  if (!schematic || !board) {
    return nextProject;
  }

  schematic.components = [
    {
      id: "cmp_r1",
      symbolRef: "sym_resistor",
      reference: "R1",
      value: "10k",
      footprintRef: "fp_r_0603",
      position: { x: 20, y: 20 },
      rotation: 0,
      mirror: false,
      fields: {
        PartNumber: "RC0603-10K",
        Manufacturer: "Mock Components",
      },
    },
    {
      id: "cmp_c1",
      symbolRef: "sym_capacitor",
      reference: "C1",
      value: "100nF",
      position: { x: 40, y: 20 },
      rotation: 0,
      mirror: false,
      fields: {
        Manufacturer: "Mock Components",
      },
    },
    {
      id: "cmp_u1",
      symbolRef: "sym_mcu_min",
      reference: "U1",
      value: "MCU_SAMPLE",
      footprintRef: "fp_qfn_32",
      position: { x: 70, y: 30 },
      rotation: 0,
      mirror: false,
      fields: {
        PartNumber: "MCU-SAMPLE-32",
        Manufacturer: "Mock Silicon",
      },
    },
  ];

  schematic.wires = [
    {
      id: "wire_1",
      points: [
        { x: 20, y: 20 },
        { x: 30, y: 20 },
      ],
      netHint: "VBUS",
    },
  ];

  schematic.labels = [
    {
      id: "label_vbus",
      name: "VBUS",
      position: { x: 32, y: 20 },
    },
  ];

  board.components = [
    {
      id: "fp_inst_r1",
      componentRef: "cmp_r1",
      footprintRef: "fp_r_0603",
      reference: "R1",
      position: { x: 10, y: 10 },
      rotation: 0,
      side: "top",
      locked: false,
    },
    {
      id: "fp_inst_u1",
      componentRef: "cmp_u1",
      footprintRef: "fp_qfn_32",
      reference: "U1",
      position: { x: 28, y: 18 },
      rotation: 0,
      side: "top",
      locked: false,
    },
  ];

  board.tracks = [
    {
      id: "track_1",
      layer: "F.Cu",
      netRef: "VBUS",
      width: 0.15,
      points: [
        { x: 11, y: 10 },
        { x: 18, y: 10 },
        { x: 24, y: 16 },
      ],
    },
  ];

  board.vias = [
    {
      id: "via_1",
      netRef: "VBUS",
      position: { x: 22, y: 13 },
      diameter: 0.4,
      drill: 0.15,
    },
  ];

  board.zones = [
    {
      id: "zone_1",
      layer: "F.Cu",
      polygon: [
        { x: 3, y: 3 },
        { x: 35, y: 3 },
        { x: 35, y: 25 },
        { x: 3, y: 25 },
      ],
    },
  ];

  board.rules = {
    minTrackWidth: 0.2,
    minClearance: 0.2,
    minViaDiameter: 0.45,
    minViaDrill: 0.2,
  };

  return nextProject;
}
