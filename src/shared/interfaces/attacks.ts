import type Phaser from "phaser";
import type { Point, Velocity } from "./geometry.ts";
import type { Boss, BossScene } from "./boss.ts";
import type { createPatternPicker } from "../../attacks/patterns.ts";

export interface AttackScene extends BossScene {
  boss: Boss;
  drawing?: { blocks(ball: Point, radius: number): boolean };
  previewHit?: Phaser.Input.Keyboard.Key;
}

export interface Shot extends Velocity {
  ball: Phaser.GameObjects.Image;
  returning: boolean;
}

export interface Wave {
  safeX?: number;
  active: boolean;
  radius?: number;
  hit?: boolean;
  release?: number;
  start(now: number, x: number, side?: number): void;
  advance(now: number, dt: number, reach: number): Point | null;
  reset(): void;
}

export interface Shape extends Wave {
  kind: string;
  edge: Point;
  breakApart(): void;
}

export interface AttackPhase {
  bounceSpeed: number;
  ballWarning?: number;
  rainWarning: number;
  gapDistance: number;
  aimInward?: boolean;
  acceleration: number;
  sweepSpeed: number;
  sweepWarning: number;
  aimedSpeed?: number;
  aimedWarning?: number;
  aimedSpacing?: number;
  recovery: { dodge: number; returned: number; hurt: number; beforePolygon?: number };
}

interface BallStyle {
  texture: string;
  warning: number;
  color: number;
  dodgeOnly?: boolean;
}

export interface AttackSet<HP extends number = number> {
  maxHP: number;
  phase(hp: HP): AttackPhase;
  createAttackPicker(): ReturnType<typeof createPatternPicker<HP>>;
  bounce: BallStyle;
  dodgeBall?: BallStyle & {
    offsets: number[];
    lowOffsets: number[];
    lowHp: number;
    spacingMs: number;
  };
  aimed?: {
    texture: string;
    radius: number;
    color: number;
    offsets?: number[];
    spacingMs?: number;
  };
  rain: {
    texture: string;
    guide: number;
    marker: number;
    followUpTarget?(wave: Wave): Pick<Point, "x"> | undefined;
  };
  sweep: {
    texture: string;
    hand: number;
    color: number;
    hitMessage: string;
    followUpTarget?(wave: Wave): Pick<Point, "x"> | undefined;
    drawWarning(g: Phaser.GameObjects.Graphics, direction: number): void;
  };
  shapes?: Record<string, new (scene: AttackScene) => Shape>;
}
