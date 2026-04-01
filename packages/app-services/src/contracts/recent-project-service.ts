import type { RecentProjectItem } from "@ecu-demo/shared-types";

export interface RecentProjectService {
  list(): Promise<RecentProjectItem[]>;
  clear(): Promise<void>;
}
