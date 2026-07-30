import type { NpcRole } from "../NpcRole";
import type {
  ActivityAnchorDefinition,
  ActivityKind,
} from "../../world/ActivityAnchorDefinition";
import type { ActivityAnchor } from "./ActivityAnchor";

export interface AnchorReservation {
  anchorId: string;
  npcId: string;
}

export interface PairedAnchorReservation {
  anchorId: string;
  partnerAnchorId: string;
  partnerNpcId: string;
}

interface MutableActivityAnchor {
  definition: ActivityAnchorDefinition;
  occupants: Set<string>;
}

export class AnchorRegistry {
  private readonly anchors = new Map<string, MutableActivityAnchor>();
  private readonly pairsByNpc = new Map<string, PairedAnchorReservation>();

  constructor(definitions: readonly ActivityAnchorDefinition[]) {
    for (const definition of [...definitions].sort((left, right) =>
      left.id.localeCompare(right.id),
    )) {
      if (!this.anchors.has(definition.id)) {
        this.anchors.set(definition.id, {
          definition,
          occupants: new Set<string>(),
        });
      }
    }
  }

  get reservationCount(): number {
    let count = 0;
    for (const anchor of this.anchors.values()) {
      count += anchor.occupants.size;
    }
    return count;
  }

  get overCapacityCount(): number {
    let count = 0;
    for (const anchor of this.anchors.values()) {
      if (anchor.occupants.size > anchor.definition.capacity) {
        count += anchor.occupants.size - anchor.definition.capacity;
      }
    }
    return count;
  }

  get activePairCount(): number {
    return this.pairsByNpc.size / 2;
  }

  reserve(anchorId: string, npcId: string): boolean {
    const anchor = this.anchors.get(anchorId);
    if (!anchor || anchor.definition.capacity <= 0) {
      return false;
    }
    if (anchor.occupants.has(npcId)) {
      return true;
    }
    if (anchor.occupants.size >= anchor.definition.capacity) {
      return false;
    }
    anchor.occupants.add(npcId);
    return true;
  }

  reservePair(
    first: AnchorReservation,
    second: AnchorReservation,
  ): boolean {
    const firstAnchor = this.anchors.get(first.anchorId);
    const secondAnchor = this.anchors.get(second.anchorId);
    if (
      !firstAnchor ||
      !secondAnchor ||
      first.npcId === second.npcId ||
      first.anchorId === second.anchorId ||
      this.pairsByNpc.has(first.npcId) ||
      this.pairsByNpc.has(second.npcId) ||
      !samePairGroup(firstAnchor.definition, secondAnchor.definition)
    ) {
      return false;
    }

    const firstAlreadyHeld = firstAnchor.occupants.has(first.npcId);
    if (!this.reserve(first.anchorId, first.npcId)) {
      return false;
    }
    if (this.reserve(second.anchorId, second.npcId)) {
      this.pairsByNpc.set(first.npcId, {
        anchorId: first.anchorId,
        partnerAnchorId: second.anchorId,
        partnerNpcId: second.npcId,
      });
      this.pairsByNpc.set(second.npcId, {
        anchorId: second.anchorId,
        partnerAnchorId: first.anchorId,
        partnerNpcId: first.npcId,
      });
      return true;
    }
    if (!firstAlreadyHeld) {
      this.release(first.anchorId, first.npcId);
    }
    return false;
  }

  release(anchorId: string, npcId: string): void {
    if (this.pairsByNpc.get(npcId)?.anchorId === anchorId) {
      this.releasePair(npcId);
      return;
    }
    this.anchors.get(anchorId)?.occupants.delete(npcId);
  }

  releaseAll(npcId: string): void {
    this.releasePair(npcId);
    for (const anchor of this.anchors.values()) {
      anchor.occupants.delete(npcId);
    }
  }

  pairFor(npcId: string): PairedAnchorReservation | null {
    const pair = this.pairsByNpc.get(npcId);
    return pair ? { ...pair } : null;
  }

  occupants(anchorId: string): readonly string[] {
    return [...(this.anchors.get(anchorId)?.occupants ?? [])].sort((left, right) =>
      left.localeCompare(right),
    );
  }

  compatible(
    role: NpcRole,
    kinds: readonly ActivityKind[],
  ): readonly ActivityAnchor[] {
    const acceptedKinds = new Set(kinds);
    return [...this.anchors.values()]
      .filter(
        (anchor) =>
          acceptedKinds.has(anchor.definition.kind) &&
          anchor.definition.allowedRoles.includes(role),
      )
      .map((anchor) => ({
        definition: anchor.definition,
        occupants: anchor.occupants,
      }));
  }

  definition(anchorId: string): ActivityAnchorDefinition | undefined {
    return this.anchors.get(anchorId)?.definition;
  }

  releaseUnusedBy(activeNpcIds: ReadonlySet<string>): void {
    for (const npcId of [...this.pairsByNpc.keys()].sort((left, right) =>
      left.localeCompare(right),
    )) {
      const pair = this.pairsByNpc.get(npcId);
      if (
        pair &&
        (!activeNpcIds.has(npcId) || !activeNpcIds.has(pair.partnerNpcId))
      ) {
        this.releasePair(npcId);
      }
    }
    for (const anchor of this.anchors.values()) {
      for (const npcId of anchor.occupants) {
        if (!activeNpcIds.has(npcId)) {
          anchor.occupants.delete(npcId);
        }
      }
    }
  }

  private releasePair(npcId: string): void {
    const pair = this.pairsByNpc.get(npcId);
    if (!pair) {
      return;
    }
    const partner = this.pairsByNpc.get(pair.partnerNpcId);
    this.anchors.get(pair.anchorId)?.occupants.delete(npcId);
    if (partner) {
      this.anchors
        .get(partner.anchorId)
        ?.occupants.delete(pair.partnerNpcId);
    }
    this.pairsByNpc.delete(npcId);
    this.pairsByNpc.delete(pair.partnerNpcId);
  }
}

function samePairGroup(
  first: ActivityAnchorDefinition,
  second: ActivityAnchorDefinition,
): boolean {
  return (
    first.pairGroup !== undefined &&
    first.pairGroup === second.pairGroup
  );
}
