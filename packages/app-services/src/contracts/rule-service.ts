import type { BoardDocument, RuleIssue, SchematicDocument } from "@ecu-demo/shared-types";

export interface RuleService {
  runErc(doc: SchematicDocument): Promise<RuleIssue[]>;
  runDrc(doc: BoardDocument): Promise<RuleIssue[]>;
}
