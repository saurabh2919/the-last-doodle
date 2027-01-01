import type Phaser from "phaser";
import type { Point } from "./geometry.ts";
import type { AttackSet } from "./attacks.ts";

export interface BossScene extends Phaser.Scene {
  body: Phaser.Physics.Arcade.Body;
  dust: Phaser.GameObjects.Particles.ParticleEmitter;
  impactDust(count: number, x: number, y: number, angle: number): void;
}

// Shared scene and projectile interactions. Individual bosses own their move lists.
export interface Boss<HP extends number = number> {
  sprite: Phaser.GameObjects.Image;
  bounds: Phaser.Geom.Rectangle;
  health: { hp: number };
  attacks: AttackSet<HP>;
  defeatComplete: boolean;
  recoil: number;
  victoryLine: string;
  defeatTaunt: string;
  reset(): void;
  enter(progress: number, target: Point): void;
  update(dt: number, target: Point): void;
  shotOrigin(side: number): Point;
  windUp(progress: number, side?: number, color?: number, dodgeOnly?: boolean): void;
  contact(ball: Point, radius: number): Point | undefined;
  takeHit(point: Point, vx: number, vy: number): boolean;
}
