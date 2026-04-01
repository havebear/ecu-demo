export type ObjectDomain = "project" | "schematic" | "pcb" | "library";
export type RuleDomain = "erc" | "drc";
export type RuleSeverity = "error" | "warning" | "info";
export type BoardLayer =
  | "F.Cu"
  | "B.Cu"
  | "F.SilkS"
  | "B.SilkS"
  | "F.Mask"
  | "B.Mask"
  | "Edge.Cuts";

export interface Point {
  x: number;
  y: number;
}

export interface ObjectRef {
  domain: ObjectDomain;
  documentId?: string;
  objectId: string;
}

export interface UnitSettings {
  length: "mm" | "mil";
  grid: number;
}

export interface ProjectMeta {
  author?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryRef {
  id: string;
  name: string;
  type: "symbol" | "footprint";
  source: "global" | "project";
}

export interface ProjectSettings {
  activeSchematicId?: string;
  activeBoardId?: string;
}

export interface PinDefinition {
  id: string;
  name: string;
  number: string;
  type: "input" | "output" | "bidirectional" | "power_in" | "power_out" | "passive";
  position: Point;
  orientation: "up" | "down" | "left" | "right";
}

export interface SymbolDefinition {
  id: string;
  name: string;
  description?: string;
  pins: PinDefinition[];
  defaultFields?: Record<string, string>;
  tags?: string[];
}

export interface PadDefinition {
  id: string;
  number: string;
  shape: "rect" | "circle" | "oval";
  position: Point;
  size: {
    width: number;
    height: number;
  };
  drill?: number;
}

export interface FootprintDefinition {
  id: string;
  name: string;
  description?: string;
  pads: PadDefinition[];
  tags?: string[];
}

export interface ComponentInstance {
  id: string;
  symbolRef: string;
  reference: string;
  value: string;
  footprintRef?: string;
  position: Point;
  rotation: number;
  mirror: boolean;
  fields: Record<string, string>;
}

export interface Wire {
  id: string;
  points: Point[];
  netHint?: string;
}

export interface NetLabel {
  id: string;
  name: string;
  position: Point;
}

export interface Junction {
  id: string;
  position: Point;
}

export interface SchematicDocument {
  id: string;
  name: string;
  pageSize: "A4" | "A3";
  grid: number;
  components: ComponentInstance[];
  wires: Wire[];
  junctions: Junction[];
  labels: NetLabel[];
}

export interface BoardOutline {
  layer: "Edge.Cuts";
  points: Point[];
}

export interface FootprintInstance {
  id: string;
  componentRef: string;
  footprintRef: string;
  reference: string;
  position: Point;
  rotation: number;
  side: "top" | "bottom";
  locked: boolean;
}

export interface Track {
  id: string;
  layer: BoardLayer;
  netRef?: string;
  width: number;
  points: Point[];
}

export interface Via {
  id: string;
  netRef?: string;
  position: Point;
  diameter: number;
  drill: number;
}

export interface Zone {
  id: string;
  layer: BoardLayer;
  netRef?: string;
  polygon: Point[];
}

export interface BoardRuleSet {
  minTrackWidth: number;
  minClearance: number;
  minViaDiameter: number;
  minViaDrill: number;
}

export interface BoardDocument {
  id: string;
  name: string;
  outline: BoardOutline;
  stackup: {
    layers: BoardLayer[];
  };
  components: FootprintInstance[];
  tracks: Track[];
  vias: Via[];
  zones: Zone[];
  rules: BoardRuleSet;
}

export interface Project {
  id: string;
  name: string;
  units: UnitSettings;
  meta: ProjectMeta;
  schematics: SchematicDocument[];
  boards: BoardDocument[];
  libraryRefs: LibraryRef[];
  settings: ProjectSettings;
}

export interface ProjectFile {
  schemaVersion: string;
  documentType: "project";
  project: Project;
}

export interface RuleIssue {
  id: string;
  ruleId: string;
  domain: RuleDomain;
  severity: RuleSeverity;
  message: string;
  anchorRef: ObjectRef;
  relatedRefs?: ObjectRef[];
}

export interface RecentProjectItem {
  name: string;
  path: string;
  lastOpenedAt: string;
}

export interface SymbolSearchResult {
  id: string;
  name: string;
  description?: string;
  tags: string[];
}

export interface FootprintSearchResult {
  id: string;
  name: string;
  description?: string;
  tags: string[];
}

export interface CreateProjectInput {
  name: string;
  path: string;
  author?: string;
}

export interface ExportBomInput {
  project: ProjectFile;
  outputDir: string;
}

export interface ExportManufacturingInput {
  project: ProjectFile;
  boardId: string;
  outputDir: string;
}

export interface ExportResult {
  success: boolean;
  files: string[];
  warnings: string[];
  errors: string[];
}
