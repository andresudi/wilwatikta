import { PerspectiveCamera, Vector3 } from "three";
import { expect, it } from "vitest";
import { LANDMARKS, SPAWNS } from "../../../src/world/WorldDefinition";
import { buildMarket } from "../../../src/world/landmarks/MarketFactory";

it("frames market canopies as a grounded cluster without an isolated strip", () => {
  const marketPosition = LANDMARKS.find(
    (landmark) => landmark.id === "living-market",
  )!.position;
  const market = buildMarket(marketPosition);
  market.root.updateMatrixWorld(true);
  const camera = new PerspectiveCamera(52, 1280 / 720, 0.12, 1600);
  camera.position.set(
    SPAWNS["market-peak"].position.x,
    1.58,
    SPAWNS["market-peak"].position.z,
  );
  camera.rotation.set(
    SPAWNS["market-peak"].pitchRadians,
    SPAWNS["market-peak"].yawRadians,
    0,
    "YXZ",
  );
  camera.updateMatrixWorld(true);

  const projection = new Vector3();
  const visibleCanopies: Array<{ name: string; x: number }> = [];
  for (const stall of market.root.children) {
    const cloth = stall.getObjectByName("woven-shade-cloth")!;
    const counter = stall.children[0]!;
    const clothNdc = cloth
      .getWorldPosition(projection)
      .project(camera)
      .toArray();
    const counterNdc = counter
      .getWorldPosition(projection)
      .project(camera)
      .toArray();
    if (Math.abs(clothNdc[0]!) < 1) {
      expect(Math.abs(counterNdc[0]!)).toBeLessThan(1);
      visibleCanopies.push({ name: stall.name, x: clothNdc[0]! });
    }
  }
  visibleCanopies.sort((left, right) => left.x - right.x);
  const largestGap = visibleCanopies
    .slice(1)
    .reduce(
      (largest, value, index) =>
        Math.max(largest, value.x - visibleCanopies[index]!.x),
      0,
    );
  expect(
    largestGap,
    `visible canopy x positions ${JSON.stringify(visibleCanopies)}`,
  ).toBeLessThanOrEqual(0.24);
});
