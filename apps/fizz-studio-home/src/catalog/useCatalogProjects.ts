// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-02
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { useQuery } from "@tanstack/react-query";
import { fetchProjects } from "../adapter/client";

const catalogProjectsKey = ["studio", "catalog", "projects"] as const;

export function useCatalogProjects() {
  return useQuery({
    queryKey: catalogProjectsKey,
    queryFn: fetchProjects,
    staleTime: 10_000,
    retry: 1,
  });
}