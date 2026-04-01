import type { RecentProjectService } from "../contracts/recent-project-service";
import type { RecentProjectItem } from "@ecu-demo/shared-types";
import { cloneDeep, persistMockStore, type MockStore } from "./store";

export class MockRecentProjectService implements RecentProjectService {
  public constructor(private readonly store: MockStore) {}

  public async list(): Promise<RecentProjectItem[]> {
    return cloneDeep(this.store.recentProjects);
  }

  public async clear(): Promise<void> {
    this.store.recentProjects = [];
    persistMockStore(this.store);
  }
}
