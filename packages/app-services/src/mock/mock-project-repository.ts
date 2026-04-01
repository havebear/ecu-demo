import type { ProjectRepository } from "../contracts/project-repository";
import type { CreateProjectInput, ProjectFile, RecentProjectItem } from "@ecu-demo/shared-types";
import { cloneDeep, persistMockStore, type MockStore } from "./store";
import { createMockProjectFile } from "./project-utils";

export class MockProjectRepository implements ProjectRepository {
  public constructor(private readonly store: MockStore) {}

  public async createProject(input: CreateProjectInput): Promise<ProjectFile> {
    if (this.store.projects.has(input.path)) {
      throw new Error(`Mock project already exists at path: ${input.path}`);
    }

    const project = createMockProjectFile(input);
    this.store.projects.set(input.path, cloneDeep(project));
    this.touchRecent(input.path, project.project.name);

    return cloneDeep(project);
  }

  public async openProject(path: string): Promise<ProjectFile> {
    const project = this.store.projects.get(path);

    if (!project) {
      throw new Error(`Mock project not found: ${path}`);
    }

    this.touchRecent(path, project.project.name);
    return cloneDeep(project);
  }

  public async saveProject(path: string, project: ProjectFile): Promise<void> {
    const nextProject = cloneDeep(project);
    nextProject.project.meta.updatedAt = new Date().toISOString();
    this.store.projects.set(path, nextProject);
    this.touchRecent(path, nextProject.project.name);
  }

  public async listRecentProjects(): Promise<RecentProjectItem[]> {
    return cloneDeep(this.store.recentProjects);
  }

  private touchRecent(path: string, name: string): void {
    const entry: RecentProjectItem = {
      path,
      name,
      lastOpenedAt: new Date().toISOString(),
    };

    this.store.recentProjects = [
      entry,
      ...this.store.recentProjects.filter((item) => item.path !== path),
    ].slice(0, 10);
    persistMockStore(this.store);
  }
}
