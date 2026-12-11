import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ErrorBoundary } from "./logging/ErrorBoundary";
import { installGlobalErrorLogging, logger } from "./logging/logger";
import "./index.css";

installGlobalErrorLogging();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      throwOnError: false,
    },
  },
});

const rootEl = document.getElementById("root");
if (!rootEl) {
  logger.error("boot", "#root missing");
  throw new Error("fizz-studio-home: #root element missing");
}

try {
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary scope="app-root">
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </ErrorBoundary>
    </StrictMode>,
  );
  logger.info("boot", "react root mounted");
} catch (err) {
  logger.capture("boot", err, "createRoot/render failed", true);
  rootEl.textContent = `Boot failed: ${err instanceof Error ? err.message : String(err)}`;
}