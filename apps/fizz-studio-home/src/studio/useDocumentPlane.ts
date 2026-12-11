// UX: docs/v0.2/PRD-V02-005/PRD-V02-005e.1.md § UL-04
// pass lifecycle 005e.1 — piece slop until this UL confirmed
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchDocumentEmptiness,
  fetchDocumentList,
  type DocumentListFamily,
} from "../adapter/client";
import { AdapterError } from "../adapter/client";

export function documentEmptinessKey(projectGuid: string) {
  return ["studio", "document", projectGuid, "emptiness"] as const;
}

export function documentListKey(projectGuid: string, family: DocumentListFamily) {
  return ["studio", "document", projectGuid, "list", family] as const;
}

export function useDocumentEmptiness(projectGuid: string | undefined) {
  return useQuery({
    queryKey: projectGuid
      ? documentEmptinessKey(projectGuid)
      : ["studio", "document", "noop"],
    queryFn: () => fetchDocumentEmptiness(projectGuid!),
    enabled: Boolean(projectGuid),
    staleTime: 3_000,
    retry: 1,
  });
}

export function useDocumentList(
  projectGuid: string | undefined,
  family: DocumentListFamily,
  enabled: boolean,
) {
  return useQuery({
    queryKey: projectGuid
      ? documentListKey(projectGuid, family)
      : ["studio", "document", "list", "noop"],
    queryFn: () => fetchDocumentList(projectGuid!, family),
    enabled: Boolean(projectGuid) && enabled,
    staleTime: 3_000,
    retry: 1,
  });
}

export function refusalFromDocumentError(error: unknown): string {
  if (error instanceof AdapterError) {
    const body = error.body as Record<string, unknown> | undefined;
    if (body?.refused === true && typeof body.code === "string") {
      return body.code;
    }
    if (typeof body?.error === "string") {
      return body.error;
    }
    return `adapter refused (${error.status})`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "unknown-error";
}

export function useInvalidateDocumentPlane(projectGuid: string | undefined) {
  const qc = useQueryClient();
  return () => {
    if (!projectGuid) return;
    void qc.invalidateQueries({ queryKey: documentEmptinessKey(projectGuid) });
    void qc.invalidateQueries({
      queryKey: ["studio", "document", projectGuid, "list"],
    });
  };
}