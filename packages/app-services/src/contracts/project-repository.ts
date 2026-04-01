import type { CreateProjectInput, ProjectFile, RecentProjectItem } from "@ecu-demo/shared-types";

export interface ProjectRepository {
  createProject(input: CreateProjectInput): Promise<ProjectFile>;
  openProject(path: string): Promise<ProjectFile>;
  saveProject(path: string, project: ProjectFile): Promise<void>;
  listRecentProjects(): Promise<RecentProjectItem[]>;
}
