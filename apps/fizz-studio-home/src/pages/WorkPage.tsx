// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-16
import { Navigate, useSearchParams } from "react-router-dom";

/** Legacy /work/:mode → Studio desk. */
export function WorkPage() {
  const [params] = useSearchParams();
  const q = params.toString();
  return <Navigate to={`/studio/desk${q ? `?${q}` : ""}`} replace />;
}
