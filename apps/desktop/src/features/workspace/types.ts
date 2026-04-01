import type { ObjectRef } from "@ecu-demo/shared-types";

export interface WorkspaceSelection {
  ref: ObjectRef;
  title: string;
  subtitle?: string;
  detail?: string;
}

export function isSameRef(a: ObjectRef | null | undefined, b: ObjectRef | null | undefined): boolean {
  if (!a || !b) {
    return false;
  }

  return a.domain === b.domain && a.documentId === b.documentId && a.objectId === b.objectId;
}
