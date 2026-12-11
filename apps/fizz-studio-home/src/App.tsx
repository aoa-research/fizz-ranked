// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-01
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ShellLayout } from "./components/ShellLayout";
import { ErrorBoundary } from "./logging/ErrorBoundary";
import { StudioProvider } from "./studio/StudioContext";
import { HomePage } from "./pages/HomePage";
import { LevelsPage } from "./pages/LevelsPage";
import { StudioLibraryPage } from "./pages/StudioLibraryPage";
import { StudioProjectPage } from "./pages/StudioProjectPage";
import { WorkbenchPage } from "./pages/WorkbenchPage";
import { WorkPage } from "./pages/WorkPage";
import { LevelRunPage } from "./pages/LevelRunPage";
import { installLevelHostNetworkGuard } from "./export/levelHostNetworkGuard";
import { setLevelHostMode } from "./export/levelHostMode";

if (typeof window !== "undefined" && window.location.pathname.includes("/level-run")) {
  setLevelHostMode(true);
  installLevelHostNetworkGuard();
}

const routerBasename =
  import.meta.env.BASE_URL === "/"
    ? undefined
    : import.meta.env.BASE_URL.replace(/\/$/, "");

export function App() {
  return (
    <StudioProvider>
      <BrowserRouter basename={routerBasename}>
        <Routes>
          <Route path="/level-run" element={<LevelRunPage />} />
          <Route element={<ShellLayout />}>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/levels" element={<LevelsPage />} />
            <Route path="/studio" element={<StudioLibraryPage />} />
            <Route
              path="/studio/project/:projectGuid"
              element={<StudioProjectPage />}
            />
            <Route
              path="/studio/desk"
              element={
                <ErrorBoundary scope="workbench-desk">
                  <WorkbenchPage />
                </ErrorBoundary>
              }
            />
            <Route
              path="/studio/workbench"
              element={<Navigate to="/studio/desk" replace />}
            />
            <Route path="/work/:mode" element={<WorkPage />} />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StudioProvider>
  );
}
