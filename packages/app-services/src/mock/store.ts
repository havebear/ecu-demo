import type {
  FootprintDefinition,
  ProjectFile,
  RecentProjectItem,
  SymbolDefinition,
} from "@ecu-demo/shared-types";

export interface MockStore {
  projects: Map<string, ProjectFile>;
  recentProjects: RecentProjectItem[];
  symbols: SymbolDefinition[];
  footprints: FootprintDefinition[];
}

interface SerializedMockStore {
  projects: Array<[string, ProjectFile]>;
  recentProjects: RecentProjectItem[];
}

const MOCK_STORE_STORAGE_KEY = "ecu-demo/mock-store/v1";

export function cloneDeep<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createMockStore(): MockStore {
  const persistedState = loadPersistedMockStore();

  return {
    projects: new Map<string, ProjectFile>(persistedState?.projects ?? []),
    recentProjects: persistedState?.recentProjects ?? [],
    symbols: createMockSymbols(),
    footprints: createMockFootprints(),
  };
}

export function persistMockStore(store: MockStore): void {
  if (!canUseLocalStorage()) {
    return;
  }

  const serializedStore: SerializedMockStore = {
    projects: Array.from(store.projects.entries()).map(([path, project]) => [path, cloneDeep(project)]),
    recentProjects: cloneDeep(store.recentProjects),
  };

  try {
    window.localStorage.setItem(MOCK_STORE_STORAGE_KEY, JSON.stringify(serializedStore));
  } catch {
    // Ignore local persistence failures and keep in-memory behavior.
  }
}

function loadPersistedMockStore(): SerializedMockStore | null {
  if (!canUseLocalStorage()) {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(MOCK_STORE_STORAGE_KEY);

    if (!rawValue) {
      return null;
    }

    const parsedValue = JSON.parse(rawValue) as Partial<SerializedMockStore>;
    const projects = Array.isArray(parsedValue.projects)
      ? parsedValue.projects.filter(isSerializedProjectEntry)
      : [];
    const recentProjects = Array.isArray(parsedValue.recentProjects)
      ? parsedValue.recentProjects.filter(isRecentProjectItem)
      : [];

    return {
      projects,
      recentProjects,
    };
  } catch {
    return null;
  }
}

function canUseLocalStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isSerializedProjectEntry(value: unknown): value is [string, ProjectFile] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === "string" &&
    typeof value[1] === "object" &&
    value[1] !== null
  );
}

function isRecentProjectItem(value: unknown): value is RecentProjectItem {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as RecentProjectItem).name === "string" &&
    typeof (value as RecentProjectItem).path === "string" &&
    typeof (value as RecentProjectItem).lastOpenedAt === "string"
  );
}

function createMockSymbols(): SymbolDefinition[] {
  return [
    {
      id: "sym_resistor",
      name: "Resistor",
      description: "Generic resistor",
      tags: ["passive", "resistor"],
      defaultFields: {
        Value: "10k",
      },
      pins: [
        {
          id: "pin_r_1",
          name: "1",
          number: "1",
          type: "passive",
          position: { x: 0, y: 0 },
          orientation: "left",
        },
        {
          id: "pin_r_2",
          name: "2",
          number: "2",
          type: "passive",
          position: { x: 10, y: 0 },
          orientation: "right",
        },
      ],
    },
    {
      id: "sym_capacitor",
      name: "Capacitor",
      description: "Generic capacitor",
      tags: ["passive", "capacitor"],
      defaultFields: {
        Value: "100nF",
      },
      pins: [
        {
          id: "pin_c_1",
          name: "1",
          number: "1",
          type: "passive",
          position: { x: 0, y: 0 },
          orientation: "left",
        },
        {
          id: "pin_c_2",
          name: "2",
          number: "2",
          type: "passive",
          position: { x: 10, y: 0 },
          orientation: "right",
        },
      ],
    },
    {
      id: "sym_mcu_min",
      name: "MCU_Min",
      description: "Minimal MCU sample",
      tags: ["mcu", "controller"],
      defaultFields: {
        Value: "MCU_SAMPLE",
      },
      pins: [
        {
          id: "pin_mcu_vcc",
          name: "VCC",
          number: "1",
          type: "power_in",
          position: { x: 0, y: 0 },
          orientation: "left",
        },
        {
          id: "pin_mcu_gnd",
          name: "GND",
          number: "2",
          type: "power_in",
          position: { x: 0, y: 10 },
          orientation: "left",
        },
        {
          id: "pin_mcu_io1",
          name: "IO1",
          number: "3",
          type: "bidirectional",
          position: { x: 20, y: 0 },
          orientation: "right",
        },
      ],
    },
  ];
}

function createMockFootprints(): FootprintDefinition[] {
  return [
    {
      id: "fp_r_0603",
      name: "R_0603",
      description: "Resistor 0603",
      tags: ["0603", "resistor"],
      pads: [
        {
          id: "pad_r_1",
          number: "1",
          shape: "rect",
          position: { x: -0.8, y: 0 },
          size: { width: 0.8, height: 1.0 },
        },
        {
          id: "pad_r_2",
          number: "2",
          shape: "rect",
          position: { x: 0.8, y: 0 },
          size: { width: 0.8, height: 1.0 },
        },
      ],
    },
    {
      id: "fp_c_0603",
      name: "C_0603",
      description: "Capacitor 0603",
      tags: ["0603", "capacitor"],
      pads: [
        {
          id: "pad_c_1",
          number: "1",
          shape: "rect",
          position: { x: -0.8, y: 0 },
          size: { width: 0.8, height: 1.0 },
        },
        {
          id: "pad_c_2",
          number: "2",
          shape: "rect",
          position: { x: 0.8, y: 0 },
          size: { width: 0.8, height: 1.0 },
        },
      ],
    },
    {
      id: "fp_qfn_32",
      name: "QFN-32_5x5_P0.5mm",
      description: "QFN 32 sample footprint",
      tags: ["mcu", "qfn"],
      pads: [
        {
          id: "pad_qfn_1",
          number: "1",
          shape: "rect",
          position: { x: -2.0, y: -1.5 },
          size: { width: 0.3, height: 1.0 },
        },
      ],
    },
  ];
}
