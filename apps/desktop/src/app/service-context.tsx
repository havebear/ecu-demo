import { createContext, useContext } from "react";
import type { PropsWithChildren } from "react";
import type { ServiceContainer } from "@ecu-demo/app-services";

const ServiceContext = createContext<ServiceContainer | null>(null);

export function ServiceProvider({
  children,
  services,
}: PropsWithChildren<{ services: ServiceContainer }>) {
  return <ServiceContext.Provider value={services}>{children}</ServiceContext.Provider>;
}

export function useServices(): ServiceContainer {
  const value = useContext(ServiceContext);

  if (!value) {
    throw new Error("Service context is missing. Wrap the app with ServiceProvider.");
  }

  return value;
}
