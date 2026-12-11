// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-01
// Fail hunt: top-header nav · arrow beside logo
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { NewProjectFlow } from "../catalog/NewProjectFlow";
import { useCatalogProjects } from "../catalog/useCatalogProjects";
import { useLocalProjects } from "../catalog/localProjectsStore";
import { sessionStore, useSessionStore } from "../session/sessionStore";
import { useStudio } from "../studio/StudioContext";
import { LIFECYCLE_VERSION } from "../constants";
import { TransportClock } from "./TransportClock";
import { TransportRegion } from "./TransportRegion";

export function ShellLayout() {
  const loc = useLocation();
  const collapsed = useSessionStore((s) => s.rankedRailCollapsed);
  const onHome = loc.pathname === "/home";
  const onLevels = loc.pathname.startsWith("/levels");
  const onStudio = loc.pathname.startsWith("/studio");
  const onDesk =
    loc.pathname.startsWith("/studio/desk") ||
    loc.pathname.startsWith("/studio/workbench");
  const { activeProjectId } = useStudio();
  const catalog = useCatalogProjects();
  const local = useLocalProjects();
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const displayName =
    local.projects.find((p) => p.project_guid === activeProjectId)
      ?.display_name ??
    catalog.data?.projects.find((p) => p.project_guid === activeProjectId)
      ?.display_name;

  useEffect(() => {
    const open = () => setNewProjectOpen(true);
    window.addEventListener("fizz-open-new-project", open);
    return () => window.removeEventListener("fizz-open-new-project", open);
  }, []);

  const catalogGuids = (catalog.data?.projects ?? []).map((p) => p.project_guid);

  return (
    <div
      className="shell"
      data-rail-collapsed={collapsed ? "1" : "0"}
      data-desk={onDesk ? "1" : "0"}
    >
      {!onDesk && (
        <>
          <aside
            className="ranked-rail"
            data-testid="ranked-sidebar"
            aria-label="FizzRanked"
          >
            <Link
              to="/home"
              className="logo"
              title="FizzRanked Home"
              aria-hidden={collapsed}
              tabIndex={collapsed ? -1 : undefined}
            >
              <img
                src="/brand/fr-solid.png"
                alt="FizzRanked"
                width={22}
                height={22}
              />
            </Link>

            <nav className="rail-nav" aria-hidden={collapsed}>
              <Link to="/home" data-active={onHome ? "1" : "0"} title="Home">
                <span className="label">Home</span>
                <small>FizzRanked</small>
              </Link>
              <Link
                to="/levels"
                data-active={onLevels ? "1" : "0"}
                title="Levels"
                onClick={() =>
                  sessionStore.setState({ rankedShellTab: "levels" })
                }
              >
                <span className="label">Levels</span>
              </Link>
              <Link
                to="/studio"
                data-active={onStudio ? "1" : "0"}
                title="Studio"
                onClick={() =>
                  sessionStore.setState({ rankedShellTab: "studio" })
                }
              >
                <span className="label">Studio</span>
              </Link>
            </nav>

            <div className="rail-foot">
              {activeProjectId && !collapsed && (
                <div className="project-chip" data-testid="header-guid">
                  <span className="name" data-testid="header-display-name">
                    {displayName ?? "Project"}
                  </span>
                  <code>{activeProjectId.slice(0, 8)}…</code>
                </div>
              )}
              <span className="lifecycle" data-testid="lifecycle-version">
                {collapsed ? "e.1" : LIFECYCLE_VERSION}
              </span>
            </div>
          </aside>

          <button
            type="button"
            className="rail-toggle"
            data-testid="ranked-rail-toggle"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            onClick={() =>
              sessionStore.setState({ rankedRailCollapsed: !collapsed })
            }
          >
            {collapsed ? "»" : "«"}
          </button>
        </>
      )}

      <div className="shell-main">
        <main className="shell-primary" data-testid="author-chrome-header">
          <Outlet />
        </main>
        {onDesk && (
          <>
            <TransportClock />
            <TransportRegion />
          </>
        )}
      </div>

      <NewProjectFlow
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        hideCatalogGuids={catalogGuids}
      />

      <style>{`
        .shell {
          --rail-w: 18px;
          --edge-gap: 80px;
          --ease: cubic-bezier(0.22, 1, 0.36, 1);
          --dur: 280ms;
          min-height: 100vh;
          display: grid;
          grid-template-columns: var(--rail-w) minmax(0, 1fr);
          transition: grid-template-columns var(--dur) var(--ease);
          position: relative;
          overflow: visible;
        }
        .shell[data-rail-collapsed="0"] {
          --rail-w: 156px;
        }
        /* Desk: no Ranked sidebar; lock to viewport; transport pinned bottom */
        .shell[data-desk="1"] {
          --rail-w: 0px;
          grid-template-columns: minmax(0, 1fr);
          height: 100vh;
          max-height: 100vh;
          min-height: 0;
          overflow: hidden;
        }
        .shell[data-desk="1"] .shell-main {
          height: 100%;
          min-height: 0;
          max-height: 100vh;
          overflow: hidden;
        }
        .shell[data-desk="1"] .shell-primary {
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .shell[data-desk="1"] .workbench-page {
          flex: 1 1 auto;
          min-height: 0;
          height: 100%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .shell[data-desk="1"] .transport-region {
          flex: 0 0 auto;
          position: sticky;
          bottom: 0;
          z-index: 30;
        }
        .ranked-rail {
          --edge-alpha: 0.55;
          position: relative;
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 12px 8px;
          border-right: none;
          background: #0a0c10;
          overflow: visible;
          min-width: 0;
          min-height: 100vh;
          transition:
            padding var(--dur) var(--ease),
            background var(--dur) var(--ease);
          z-index: 2;
        }
        .shell[data-rail-collapsed="0"] .ranked-rail {
          --edge-alpha: 0.92;
        }
        .ranked-rail::before,
        .ranked-rail::after {
          content: "";
          position: absolute;
          right: 0;
          width: 1px;
          background: rgba(90, 108, 130, var(--edge-alpha));
          pointer-events: none;
          z-index: 1;
          transition: background var(--dur) var(--ease), opacity var(--dur) var(--ease);
          box-shadow: 0 0 0 0.5px rgba(90, 108, 130, calc(var(--edge-alpha) * 0.35));
        }
        .ranked-rail::before {
          top: 0;
          height: calc(50% - (var(--edge-gap) / 2));
        }
        .ranked-rail::after {
          bottom: 0;
          height: calc(50% - (var(--edge-gap) / 2));
        }
        .shell[data-rail-collapsed="1"] .ranked-rail {
          padding: 0;
          pointer-events: none;
          background: #0a0c10;
        }
        .logo {
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 0;
          flex-shrink: 0;
          align-self: flex-start;
          opacity: 0;
          transform: translateX(-6px) scale(0.85);
          pointer-events: none;
          transition:
            opacity var(--dur) var(--ease),
            transform var(--dur) var(--ease);
        }
        .shell[data-rail-collapsed="0"] .logo {
          opacity: 1;
          transform: translateX(0) scale(1);
          pointer-events: auto;
        }
        .rail-toggle {
          position: fixed;
          top: 50%;
          left: var(--rail-w);
          z-index: 2147483000;
          width: 44px;
          height: var(--edge-gap, 80px);
          padding: 0;
          margin: 0;
          transform: translate(-50%, -50%);
          transition:
            left var(--dur) var(--ease),
            color 200ms var(--ease),
            opacity 200ms var(--ease),
            transform 200ms var(--ease);
          font-size: 26px;
          font-weight: 600;
          letter-spacing: -0.06em;
          line-height: 1;
          color: rgba(197, 206, 217, 0.55);
          border-radius: 0;
          background: transparent;
          border: none;
          box-shadow: none;
          pointer-events: auto;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .shell[data-rail-collapsed="0"] .rail-toggle {
          color: rgba(197, 206, 217, 0.85);
        }
        .rail-toggle:hover {
          color: var(--cyan);
          background: transparent;
          border: none;
          opacity: 1;
        }
        .rail-toggle:active {
          color: #9af6ff;
          transform: translate(-50%, -50%) scale(0.94);
        }
        .rail-nav {
          display: flex;
          flex-direction: column;
          gap: 2px;
          opacity: 0;
          pointer-events: none;
          transform: translateX(-8px);
          transition:
            opacity var(--dur) var(--ease),
            transform var(--dur) var(--ease);
        }
        .shell[data-rail-collapsed="0"] .rail-nav {
          opacity: 1;
          pointer-events: auto;
          transform: translateX(0);
        }
        .rail-nav a {
          display: flex;
          flex-direction: column;
          gap: 1px;
          padding: 8px 10px;
          border-radius: 0;
          color: var(--muted);
          text-decoration: none;
          font-size: 13px;
          white-space: nowrap;
          background: transparent;
          transition:
            color 180ms var(--ease),
            background 180ms var(--ease),
            transform 180ms var(--ease);
        }
        .rail-nav a:hover {
          color: var(--text);
          background: #12171f;
        }
        .rail-nav a:active {
          transform: scale(0.98);
          background: #151a22;
        }
        .rail-nav a small {
          font-size: 10px;
          color: inherit;
          opacity: 0.7;
          transition: opacity 180ms var(--ease);
        }
        .rail-nav a[data-active="1"] {
          color: var(--cyan);
          background: #151a22;
        }
        .rail-nav a[data-active="1"]:hover {
          color: #9af6ff;
          background: #1a222c;
        }
        .rail-foot {
          margin-top: auto;
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
          align-items: flex-start;
          opacity: 0;
          pointer-events: none;
          transition: opacity var(--dur) var(--ease);
        }
        .shell[data-rail-collapsed="0"] .rail-foot {
          opacity: 1;
          pointer-events: auto;
        }
        .shell[data-rail-collapsed="1"] .lifecycle {
          opacity: 0;
          max-height: 0;
          overflow: hidden;
          transition: opacity var(--dur) var(--ease), max-height var(--dur) var(--ease);
        }
        .project-chip {
          display: flex;
          flex-direction: column;
          gap: 2px;
          font-size: 11px;
          min-width: 0;
          opacity: 0;
          transition: opacity var(--dur) var(--ease);
        }
        .shell[data-rail-collapsed="0"] .project-chip {
          opacity: 1;
        }
        .project-chip .name {
          color: var(--text);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .project-chip code {
          font-size: 10px;
          color: var(--muted);
        }
        .lifecycle {
          font-size: 9px;
          font-family: ui-monospace, monospace;
          color: var(--muted);
          letter-spacing: 0.02em;
          white-space: nowrap;
          overflow: hidden;
          transition: opacity var(--dur) var(--ease);
        }
        .shell-main {
          display: flex;
          flex-direction: column;
          min-width: 0;
          min-height: 100vh;
        }
        .shell-primary {
          flex: 1;
          overflow: auto;
          min-height: 0;
        }
      `}</style>
    </div>
  );
}
