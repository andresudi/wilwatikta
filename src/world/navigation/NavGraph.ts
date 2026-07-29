import type { Vec3 } from "../WorldTypes";

export interface NavNodeDefinition {
  id: string;
  position: Vec3;
}

export interface NavEdgeDefinition {
  from: string;
  to: string;
}

interface OpenNode {
  id: string;
  fScore: number;
}

export class NavGraph {
  private readonly nodes = new Map<string, NavNodeDefinition>();
  private readonly neighbors = new Map<string, string[]>();

  constructor(
    nodes: readonly NavNodeDefinition[],
    edges: readonly NavEdgeDefinition[],
  ) {
    for (const node of nodes) {
      this.nodes.set(node.id, node);
      this.neighbors.set(node.id, []);
    }
    for (const edge of edges) {
      if (!this.nodes.has(edge.from) || !this.nodes.has(edge.to)) {
        continue;
      }
      this.neighbors.get(edge.from)!.push(edge.to);
      this.neighbors.get(edge.to)!.push(edge.from);
    }
    for (const adjacent of this.neighbors.values()) {
      adjacent.sort((left, right) => left.localeCompare(right));
    }
  }

  hasConnection(from: string, to: string): boolean {
    return this.neighbors.get(from)?.includes(to) ?? false;
  }

  findPath(startNodeId: string, endNodeId: string): readonly Vec3[] {
    const start = this.nodes.get(startNodeId);
    const end = this.nodes.get(endNodeId);
    if (!start || !end) {
      return [];
    }
    if (startNodeId === endNodeId) {
      return [{ ...start.position }];
    }

    const cameFrom = new Map<string, string>();
    const gScore = new Map<string, number>([[startNodeId, 0]]);
    const open: OpenNode[] = [
      {
        id: startNodeId,
        fScore: distance(start.position, end.position),
      },
    ];
    const closed = new Set<string>();

    while (open.length > 0) {
      open.sort(
        (left, right) =>
          left.fScore - right.fScore || left.id.localeCompare(right.id),
      );
      const current = open.shift()!;
      if (closed.has(current.id)) {
        continue;
      }
      if (current.id === endNodeId) {
        return this.reconstructPath(cameFrom, current.id);
      }
      closed.add(current.id);

      const currentNode = this.nodes.get(current.id)!;
      for (const neighborId of this.neighbors.get(current.id) ?? []) {
        if (closed.has(neighborId)) {
          continue;
        }
        const neighbor = this.nodes.get(neighborId)!;
        const tentative =
          (gScore.get(current.id) ?? Number.POSITIVE_INFINITY) +
          distance(currentNode.position, neighbor.position);
        const previous = gScore.get(neighborId);
        if (previous !== undefined && tentative >= previous - 1e-9) {
          continue;
        }
        cameFrom.set(neighborId, current.id);
        gScore.set(neighborId, tentative);
        open.push({
          id: neighborId,
          fScore: tentative + distance(neighbor.position, end.position),
        });
      }
    }
    return [];
  }

  private reconstructPath(
    cameFrom: ReadonlyMap<string, string>,
    endNodeId: string,
  ): readonly Vec3[] {
    const ids = [endNodeId];
    let current = endNodeId;
    while (cameFrom.has(current)) {
      current = cameFrom.get(current)!;
      ids.push(current);
    }
    ids.reverse();
    return ids.map((id) => ({ ...this.nodes.get(id)!.position }));
  }
}

function distance(from: Vec3, to: Vec3): number {
  return Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
}
