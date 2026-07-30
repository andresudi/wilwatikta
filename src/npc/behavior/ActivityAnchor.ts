import type { ActivityAnchorDefinition } from "../../world/ActivityAnchorDefinition";

export interface ActivityAnchor {
  readonly definition: ActivityAnchorDefinition;
  readonly occupants: ReadonlySet<string>;
}
