import { Component, type ErrorInfo, type ReactNode } from "react";
import { logger } from "./logger";

type Props = {
  scope: string;
  children: ReactNode;
  /** Optional fallback; default is a visible crash panel. */
  fallback?: ReactNode;
};

type State = {
  error: Error | null;
};

/** Catches React render crashes — shows stack + logger ring (no browser MCP needed). */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error(this.props.scope, error.message, {
      stack: error.stack,
      componentStack: info.componentStack,
    });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    const dump = logger.dump(30);
    return (
      <div
        data-testid="error-boundary"
        data-scope={this.props.scope}
        style={{
          margin: 12,
          padding: 14,
          border: "1px solid #ff6b7a",
          background: "#1a0c0e",
          color: "#e8edf4",
          fontFamily: "ui-monospace, monospace",
          fontSize: 12,
          maxHeight: "80vh",
          overflow: "auto",
        }}
      >
        <h2 style={{ margin: "0 0 8px", color: "#ff6b7a", fontSize: 14 }}>
          Crash — {this.props.scope}
        </h2>
        <pre style={{ whiteSpace: "pre-wrap", margin: "0 0 12px" }}>
          {error.name}: {error.message}
          {"\n"}
          {error.stack}
        </pre>
        <button
          type="button"
          onClick={() => this.setState({ error: null })}
          style={{ marginBottom: 12 }}
        >
          Try recover
        </button>
        <h3 style={{ margin: "0 0 6px", fontSize: 11, color: "#8a96a8" }}>
          Recent logs
        </h3>
        <pre style={{ whiteSpace: "pre-wrap", margin: 0, color: "#8a96a8" }}>
          {dump || "(empty)"}
        </pre>
      </div>
    );
  }
}
