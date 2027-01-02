import type Phaser from "phaser";
import type { Boss, BossScene } from "./boss.ts";
import type { Combat } from "../../combat/combat.ts";
import type { Drawing } from "../../drawing.ts";
import type { Health } from "../../health.ts";
import type { HitReaction } from "../../hit.ts";
import type { DuelIntro } from "../../intro.ts";

export type Controls = Record<"A" | "D" | "LEFT" | "RIGHT" | "SPACE" | "SHIFT" | "R" | "E", Phaser.Input.Keyboard.Key>;

export interface GameScene extends BossScene {
  player: Phaser.GameObjects.Zone;
  sprite: Phaser.GameObjects.Image;
  counter: Phaser.GameObjects.Text;
  hint: Phaser.GameObjects.Text;
  keys: Controls;
  hit: HitReaction;
  combat: Combat;
  drawing?: Drawing;
  health?: Health;
  boss?: Boss;
  intro?: DuelIntro;
  result?: HTMLDialogElement;
  previewHit?: Phaser.Input.Keyboard.Key;
  readonly playTime: number;
  pausedMs: number;
  facing: number;
  lastX: number;
  runDistance: number;
  grounded: boolean;
  lastGround: number;
  landEnd: number;
  jumpUntil: number;
  dashEnd: number;
  readyAt: number;
  lastDust: number;
  resetRun(): void;
}
