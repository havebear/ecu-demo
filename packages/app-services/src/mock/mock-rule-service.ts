import type { RuleService } from "../contracts/rule-service";
import type { BoardDocument, RuleIssue, SchematicDocument } from "@ecu-demo/shared-types";

export class MockRuleService implements RuleService {
  public async runErc(doc: SchematicDocument): Promise<RuleIssue[]> {
    const issues: RuleIssue[] = [];
    const seenReferences = new Map<string, string>();

    for (const component of doc.components) {
      if (!component.footprintRef) {
        issues.push({
          id: `erc_missing_footprint_${component.id}`,
          ruleId: "ERC-R003",
          domain: "erc",
          severity: "error",
          message: `${component.reference} has no footprint assigned.`,
          anchorRef: {
            domain: "schematic",
            documentId: doc.id,
            objectId: component.id,
          },
        });
      }

      if (seenReferences.has(component.reference)) {
        issues.push({
          id: `erc_duplicate_reference_${component.id}`,
          ruleId: "ERC-R002",
          domain: "erc",
          severity: "error",
          message: `Duplicate reference detected: ${component.reference}.`,
          anchorRef: {
            domain: "schematic",
            documentId: doc.id,
            objectId: component.id,
          },
          relatedRefs: [
            {
              domain: "schematic",
              documentId: doc.id,
              objectId: seenReferences.get(component.reference) as string,
            },
          ],
        });
      } else {
        seenReferences.set(component.reference, component.id);
      }
    }

    if (doc.components.length > 1 && doc.wires.length === 0) {
      issues.push({
        id: `erc_no_connectivity_${doc.id}`,
        ruleId: "ERC-R004",
        domain: "erc",
        severity: "warning",
        message: "No schematic wiring found. Networks may still be floating.",
        anchorRef: {
          domain: "schematic",
          documentId: doc.id,
          objectId: doc.id,
        },
      });
    }

    return issues;
  }

  public async runDrc(doc: BoardDocument): Promise<RuleIssue[]> {
    const issues: RuleIssue[] = [];

    if (doc.outline.points.length < 3) {
      issues.push({
        id: `drc_outline_invalid_${doc.id}`,
        ruleId: "DRC-R004",
        domain: "drc",
        severity: "error",
        message: "Board outline is missing or invalid.",
        anchorRef: {
          domain: "pcb",
          documentId: doc.id,
          objectId: doc.id,
        },
      });
    }

    for (const track of doc.tracks) {
      if (track.width < doc.rules.minTrackWidth) {
        issues.push({
          id: `drc_track_width_${track.id}`,
          ruleId: "DRC-R001",
          domain: "drc",
          severity: "error",
          message: `Track width ${track.width}mm is below the minimum ${doc.rules.minTrackWidth}mm.`,
          anchorRef: {
            domain: "pcb",
            documentId: doc.id,
            objectId: track.id,
          },
        });
      }
    }

    for (const via of doc.vias) {
      if (via.diameter < doc.rules.minViaDiameter || via.drill < doc.rules.minViaDrill) {
        issues.push({
          id: `drc_via_size_${via.id}`,
          ruleId: "DRC-R003",
          domain: "drc",
          severity: "error",
          message: "Via size is below the configured minimum rule.",
          anchorRef: {
            domain: "pcb",
            documentId: doc.id,
            objectId: via.id,
          },
        });
      }
    }

    for (const zone of doc.zones) {
      if (!zone.netRef) {
        issues.push({
          id: `drc_zone_net_${zone.id}`,
          ruleId: "DRC-R005",
          domain: "drc",
          severity: "warning",
          message: "Copper zone has no assigned net.",
          anchorRef: {
            domain: "pcb",
            documentId: doc.id,
            objectId: zone.id,
          },
        });
      }
    }

    return issues;
  }
}
