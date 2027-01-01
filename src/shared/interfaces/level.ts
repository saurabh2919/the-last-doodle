import type { BossId } from "../../bosses/registry.ts";

export type Platform = [x: number, y: number, width: number];

export interface Level {
  name: string;
  title: string;
  href: string;
  height: number;
  layout: Platform[];
  instructions: string;
  boss?: BossId;
}
