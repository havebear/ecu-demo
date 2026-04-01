import type { ServiceContainer } from "../contracts/service-container";
import { MockExportService } from "./mock-export-service";
import { MockLibraryRepository } from "./mock-library-repository";
import { MockProjectRepository } from "./mock-project-repository";
import { MockRecentProjectService } from "./mock-recent-project-service";
import { MockRuleService } from "./mock-rule-service";
import { createMockStore } from "./store";

export function createMockServices(): ServiceContainer {
  const store = createMockStore();

  return {
    projects: new MockProjectRepository(store),
    libraries: new MockLibraryRepository(store),
    rules: new MockRuleService(),
    exports: new MockExportService(),
    recentProjects: new MockRecentProjectService(store),
  };
}
