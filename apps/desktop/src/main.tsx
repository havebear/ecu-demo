import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./app/App";
import { ServiceProvider } from "./app/service-context";
import { runtimeMode, services } from "./app/runtime";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ServiceProvider services={services}>
      <App runtimeMode={runtimeMode} />
    </ServiceProvider>
  </React.StrictMode>,
);
