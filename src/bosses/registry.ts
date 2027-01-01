import type Phaser from "phaser";
import type { ClassroomHP } from "./classroom.ts";
import { Professor } from "./professor.js";

type Point = { x: number; y: number };

// Shared scene and projectile interactions. Individual bosses own their move lists.
export interface Boss<HP extends number = number> {
  sprite: Phaser.GameObjects.Image;
  bounds: Phaser.Geom.Rectangle;
  health: { hp: number };
  attacks: {
    maxHP: number;
    phase(hp: HP): { bounceSpeed: number };
    createAttackPicker(): (hp: HP) => string;
  };
  victoryLine: string;
  defeatTaunt: string;
  reset(): void;
  enter(progress: number, target: Point): void;
  update(dt: number, target: Point): void;
  shotOrigin(side: -1 | 1): Point;
  windUp(progress: number, side?: -1 | 1, color?: number, dodgeOnly?: boolean): void;
  contact(ball: Point, radius: number): Point | undefined;
  takeHit(point: Point, vx: number, vy: number): boolean;
}

type BossConstructor<HP extends number> = new (scene: Phaser.Scene) => Boss<HP>;

export const bosses = {
  professor: Professor satisfies BossConstructor<ClassroomHP>,
};
export type BossId = keyof typeof bosses;
