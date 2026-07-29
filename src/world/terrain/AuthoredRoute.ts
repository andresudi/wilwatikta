const ROUTE_START_Z = 92;
const ROUTE_LENGTH = 505;
const VEGETATION_PADDING = 1.5;

export function authoredRouteCenterX(z: number): number {
  return Math.sin(z * 0.008) * 3.2 + Math.sin(z * 0.019) * 1.1;
}

export function authoredRouteHalfWidth(z: number): number {
  const amount = clamp01((ROUTE_START_Z - z) / ROUTE_LENGTH);
  return 3.2 + amount * 1.15;
}

export function isVegetationPositionAllowed(x: number, z: number): boolean {
  const distanceFromRoute = Math.abs(x - authoredRouteCenterX(z));
  return distanceFromRoute >= authoredRouteHalfWidth(z) + VEGETATION_PADDING;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
