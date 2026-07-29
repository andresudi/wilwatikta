import { describe, expect, it } from "vitest";
import { NavGraph } from "../../../src/world/navigation/NavGraph";

const nodes = [
  { id: "start", position: { x: 0, y: 0, z: 0 } },
  { id: "alpha", position: { x: -1, y: 0, z: -1 } },
  { id: "beta", position: { x: 1, y: 0, z: -1 } },
  { id: "end", position: { x: 0, y: 0, z: -2 } },
  { id: "island", position: { x: 20, y: 0, z: 20 } },
] as const;

describe("NavGraph", () => {
  it("returns exact endpoint world positions for a connected path", () => {
    const graph = new NavGraph(nodes, [
      { from: "start", to: "alpha" },
      { from: "alpha", to: "end" },
    ]);

    expect(graph.findPath("start", "end")).toEqual([
      { x: 0, y: 0, z: 0 },
      { x: -1, y: 0, z: -1 },
      { x: 0, y: 0, z: -2 },
    ]);
  });

  it("uses stable node-id neighbor ordering when A-star costs tie", () => {
    const reversedEdges = [
      { from: "start", to: "beta" },
      { from: "beta", to: "end" },
      { from: "start", to: "alpha" },
      { from: "alpha", to: "end" },
    ] as const;

    const first = new NavGraph(nodes, reversedEdges).findPath("start", "end");
    const repeated = new NavGraph(nodes, [...reversedEdges].reverse()).findPath(
      "start",
      "end",
    );

    expect(first).toEqual([
      { x: 0, y: 0, z: 0 },
      { x: -1, y: 0, z: -1 },
      { x: 0, y: 0, z: -2 },
    ]);
    expect(repeated).toEqual(first);
  });

  it("returns an empty path for missing or disconnected nodes", () => {
    const graph = new NavGraph(nodes, []);

    expect(graph.findPath("start", "island")).toEqual([]);
    expect(graph.findPath("missing", "end")).toEqual([]);
  });
});
