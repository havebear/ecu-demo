import type { ExportService } from "../contracts/export-service";
import type { LibraryRepository } from "../contracts/library-repository";
import type { ProjectRepository } from "../contracts/project-repository";
import type { RecentProjectService } from "../contracts/recent-project-service";
import type { RuleService } from "../contracts/rule-service";
import type { ServiceContainer } from "../contracts/service-container";
import type {
  BoardDocument,
  CreateProjectInput,
  ExportBomInput,
  ExportManufacturingInput,
  ExportResult,
  FootprintDefinition,
  FootprintSearchResult,
  ProjectFile,
  RecentProjectItem,
  RuleIssue,
  SchematicDocument,
  SymbolDefinition,
  SymbolSearchResult,
} from "@ecu-demo/shared-types";

export function createTauriServices(): ServiceContainer {
  return {
    projects: new TauriProjectRepository(),
    libraries: new TauriLibraryRepository(),
    rules: new TauriRuleService(),
    exports: new TauriExportService(),
    recentProjects: new TauriRecentProjectService(),
  };
}

class TauriProjectRepository implements ProjectRepository {
  public async createProject(_input: CreateProjectInput): Promise<ProjectFile> {
    throw notImplemented("projects.createProject");
  }

  public async openProject(_path: string): Promise<ProjectFile> {
    throw notImplemented("projects.openProject");
  }

  public async saveProject(_path: string, _project: ProjectFile): Promise<void> {
    throw notImplemented("projects.saveProject");
  }

  public async listRecentProjects(): Promise<RecentProjectItem[]> {
    throw notImplemented("projects.listRecentProjects");
  }
}

class TauriLibraryRepository implements LibraryRepository {
  public async searchSymbols(_query: string): Promise<SymbolSearchResult[]> {
    throw notImplemented("libraries.searchSymbols");
  }

  public async searchFootprints(_query: string): Promise<FootprintSearchResult[]> {
    throw notImplemented("libraries.searchFootprints");
  }

  public async getSymbol(_id: string): Promise<SymbolDefinition | null> {
    throw notImplemented("libraries.getSymbol");
  }

  public async getFootprint(_id: string): Promise<FootprintDefinition | null> {
    throw notImplemented("libraries.getFootprint");
  }
}

class TauriRuleService implements RuleService {
  public async runErc(_doc: SchematicDocument): Promise<RuleIssue[]> {
    throw notImplemented("rules.runErc");
  }

  public async runDrc(_doc: BoardDocument): Promise<RuleIssue[]> {
    throw notImplemented("rules.runDrc");
  }
}

class TauriExportService implements ExportService {
  public async exportBom(_input: ExportBomInput): Promise<ExportResult> {
    throw notImplemented("exports.exportBom");
  }

  public async exportManufacturing(_input: ExportManufacturingInput): Promise<ExportResult> {
    throw notImplemented("exports.exportManufacturing");
  }
}

class TauriRecentProjectService implements RecentProjectService {
  public async list(): Promise<RecentProjectItem[]> {
    throw notImplemented("recentProjects.list");
  }

  public async clear(): Promise<void> {
    throw notImplemented("recentProjects.clear");
  }
}

function notImplemented(action: string): Error {
  return new Error(`Tauri adapter is not implemented yet: ${action}`);
}
