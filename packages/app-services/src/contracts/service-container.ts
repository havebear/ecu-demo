import type { ExportService } from "./export-service";
import type { LibraryRepository } from "./library-repository";
import type { ProjectRepository } from "./project-repository";
import type { RecentProjectService } from "./recent-project-service";
import type { RuleService } from "./rule-service";

export interface ServiceContainer {
  projects: ProjectRepository;
  libraries: LibraryRepository;
  rules: RuleService;
  exports: ExportService;
  recentProjects: RecentProjectService;
}
