import { createMockServices, createTauriServices } from "@ecu-demo/app-services";
import type { ServiceContainer } from "@ecu-demo/app-services";

export type RuntimeMode = "mock" | "tauri";

export const runtimeMode: RuntimeMode =
  import.meta.env.VITE_RUNTIME_MODE === "tauri" ? "tauri" : "mock";

export const services: ServiceContainer =
  runtimeMode === "tauri" ? createTauriServices() : createMockServices();
