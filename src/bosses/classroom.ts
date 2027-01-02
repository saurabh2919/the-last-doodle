import type { AttackPhase, Wave } from "../shared/interfaces/attacks.ts";
import type { Patterns, PatternRules } from "../shared/interfaces/patterns.ts";
import type Phaser from "phaser";
import { createPatternPicker } from "../attacks/patterns.ts";
import { ShrinkingPolygon } from "./geometry.ts";
import { paint } from "../art.ts";
import { drawEdgeArrows } from "../attacks/arrows.ts";

export type ClassroomHP = 1 | 2 | 3 | 4 | 5;
type Move = "bounce" | "polygon" | "rain" | "aimed" | "dodgeBall" | "sweep";

export interface ClassroomPhase extends AttackPhase {
  polygonWarning: number;
  aimedWarning: number;
  aimedSpacing: number;
  aimedSpeed: number;
  shrinkTime: number;
  tilt: number;
  recovery: { dodge: number; returned: number; hurt: number; beforePolygon: number };
}

// Pick a row when an attack starts so its timing stays fixed through the wave.
// Distances are in pixels, speeds in px/s and warning times in ms.
const PHASES: Record<ClassroomHP, ClassroomPhase> = {
  5: {
    aimInward: true,
    gapDistance: 300,
    ballWarning: 450,
    polygonWarning: 330,
    rainWarning: 980,
    acceleration: 750,
    bounceSpeed: 460,
    sweepSpeed: 760,
    sweepWarning: 770,
    aimedWarning: 850,
    aimedSpacing: 100,
    aimedSpeed: 665,
    shrinkTime: 1660,
    tilt: 0,
    recovery: { dodge: 240, returned: 400, hurt: 550, beforePolygon: 520 },
  },
  4: {
    gapDistance: 310,
    ballWarning: 450,
    polygonWarning: 330,
    rainWarning: 830,
    acceleration: 1010,
    bounceSpeed: 490,
    sweepSpeed: 835,
    sweepWarning: 700,
    aimedWarning: 620,
    aimedSpacing: 75,
    aimedSpeed: 735,
    shrinkTime: 1540,
    tilt: 0,
    recovery: { dodge: 215, returned: 380, hurt: 520, beforePolygon: 480 },
  },
  3: {
    gapDistance: 320,
    ballWarning: 450,
    polygonWarning: 330,
    rainWarning: 710,
    acceleration: 1310,
    bounceSpeed: 540,
    sweepSpeed: 925,
    sweepWarning: 640,
    aimedWarning: 400,
    aimedSpacing: 50,
    aimedSpeed: 820,
    shrinkTime: 1395,
    tilt: 0,
    recovery: { dodge: 190, returned: 365, hurt: 490, beforePolygon: 440 },
  },
  2: {
    gapDistance: 330,
    polygonWarning: 360,
    rainWarning: 660,
    acceleration: 1780,
    bounceSpeed: 585,
    sweepSpeed: 1025,
    sweepWarning: 610,
    aimedWarning: 350,
    aimedSpacing: 35,
    aimedSpeed: 930,
    shrinkTime: 1280,
    tilt: 0,
    recovery: { dodge: 150, returned: 350, hurt: 460, beforePolygon: 400 },
  },
  1: {
    gapDistance: 340,
    polygonWarning: 360,
    rainWarning: 590,
    acceleration: 2250,
    bounceSpeed: 640,
    sweepSpeed: 1130,
    sweepWarning: 530,
    aimedWarning: 280,
    aimedSpacing: 25,
    aimedSpeed: 1020,
    shrinkTime: 1160,
    tilt: 0.15,
    recovery: { dodge: 110, returned: 340, hurt: 430, beforePolygon: 360 },
  },
};

// Timings are measured from the wave's release, including the star wind-up.
const middle = {
  minHazards: 3, chance: 0.45,
  launchAfter: { rain: 620, sweep: 1240, aimed: 780 },
};
const finale = {
  minHazards: 4, chance: 0.8,
  launchAfter: { rain: 260, sweep: 780, aimed: 600 },
  overlap: true,
};
// Start the ruler cue after aim locks, leaving time to dash before jumping.
function pairedSweep(chance: number, dodgeBall: number, rain: number) {
  return { chance, warningAfter: { aimed: 0, dodgeBall, rain } };
}

const RULES: Record<ClassroomHP, PatternRules<Move>> = {
  5: { maxHazards: 4 },
  4: { maxHazards: 5 },
  3: { maxHazards: 5 },
  2: { maxHazards: 6, maxRepeat: 2, combo: middle, pairedSweep: pairedSweep(0.43, 440, 120) },
  1: { maxHazards: 6, maxRepeat: 2, combo: finale, pairedSweep: pairedSweep(0.6, 400, 80) },
};

// Relative weights before applying repeat and streak limits.
const WEIGHTS: Record<ClassroomHP, Record<Move, number>> = {
  5: { bounce: 14, polygon: 14, rain: 18, aimed: 18, dodgeBall: 17, sweep: 19 },
  4: { bounce: 9, polygon: 9, rain: 20, aimed: 20, dodgeBall: 20, sweep: 22 },
  3: { bounce: 3, polygon: 5, rain: 21, aimed: 23, dodgeBall: 23, sweep: 25 },
  2: { bounce: 0.6, polygon: 1.75, rain: 22, aimed: 22.4, dodgeBall: 25.25, sweep: 28 },
  1: { bounce: 0.1, polygon: 0.75, rain: 21, aimed: 21.15, dodgeBall: 27, sweep: 30 },
};

// Health is a number at the scene boundary. Only living phases have attack data.
function phaseIndex(hp: number): ClassroomHP {
  if (hp === 1 || hp === 2 || hp === 3 || hp === 4 || hp === 5) return hp;
  throw new RangeError("No classroom phase for " + hp + " HP");
}

const patterns: Patterns<Move> = {
  weights: hp => WEIGHTS[phaseIndex(hp)],
  rules: hp => RULES[phaseIndex(hp)],
  counters: ["bounce", "polygon"],
};

export const classroom = {
  phase: (hp: number) => PHASES[phaseIndex(hp)],
  maxHP: 5,
  createAttackPicker: (random?: () => number) => createPatternPicker(patterns, random),
  shapes: { polygon: ShrinkingPolygon },
  aimed: {
    texture: "compassNeedle",
    radius: 6,
    color: 0xb45320,
    offsets: [0, -36, 36],
  },
  bounce: { texture: "pinkStar", warning: 500, color: 0xed5891 },
  dodgeBall: {
    texture: "blueCross",
    warning: 500,
    color: 0x245acb,
    dodgeOnly: true,
    offsets: [-52, 0, 52],
    lowHp: 2,
    lowOffsets: [-78, -26, 26, 78],
    spacingMs: 100,
  },
  rain: {
    texture: "rainTriangle", guide: 0x99501c, marker: 0xffca42,
    // A runner can still be a full lane away when the final star fires.
    followUpTarget: (wave: Wave) => wave.safeX === undefined ? undefined : { x: wave.safeX },
  },
  sweep: {
    texture: "sweepRuler",
    color: 0xffca42,
    hand: -1,
    drawWarning: (g: Phaser.GameObjects.Graphics, direction: number) =>
      drawEdgeArrows(g, direction, 0xffca42, 0x212839),
    hitMessage: "Jump the ruler!",
  },
};

// The drill already prepares pinkStar in art.js.
export function prepareClassroomAttacks(scene: Phaser.Scene) {
  paint(scene, classroom.dodgeBall.texture, 42, 42, (c: CanvasRenderingContext2D) => {
    c.beginPath();
    c.arc(21, 21, 18, 0, Math.PI * 2);
    c.fillStyle = "#245acb";
    c.fill();
    c.lineWidth = 3;
    c.stroke();
    c.strokeStyle = "#fff9e7";
    c.lineWidth = 5;
    c.stroke(new Path2D("M13 13L29 29 M29 12L13 30"));
  });

  paint(scene, classroom.aimed.texture, 52, 20, (c: CanvasRenderingContext2D) => {
    c.lineWidth = 2;
    c.fillRect(8, 4, 26, 12);
    c.fillStyle = "#ffca42";
    for (let x = 10; x < 30; x += 7)
      c.fill(new Path2D(`M${x} 15 l4 -10 h4 l-4 10 Z`));
    const point = new Path2D("M33 4 L51 10 L33 16 Z");
    c.fillStyle = "#fff9e7";
    c.fill(point);
    c.stroke(point);
    c.beginPath();
    c.arc(9, 10, 8, 0, Math.PI * 2);
    c.fillStyle = "#ffca42";
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(9, 10, 3, 0, Math.PI * 2);
    c.stroke();
  });

  paint(scene, classroom.rain.texture, 44, 42, (c: CanvasRenderingContext2D) => {
    const shape = new Path2D("M2 4 L42 3 L22 39 Z");
    c.fill(shape);
    c.strokeStyle = "#212839";
    c.lineWidth = 3;
    c.stroke(shape);
    c.clip(shape);
    c.strokeStyle = "#ffca42";
    c.lineWidth = 5;
    for (let i = -36; i < 46; i += 13) {
      c.stroke(new Path2D(`M${i} 42 l42 -42`));
    }
  });

  paint(scene, classroom.sweep.texture, 176, 48, (c: CanvasRenderingContext2D) => {
    c.fillStyle = "#ffca42";
    c.lineWidth = 3;
    c.fillRect(2, 2, c.canvas.width - 4, c.canvas.height - 4);
    c.strokeRect(2, 2, c.canvas.width - 4, c.canvas.height - 4);
    for (let i = 0; i <= 20; i++) {
      const x = 8 + i * 8;
      c.stroke(new Path2D("M" + x + " 3 v" + (i % 5 ? 8 : 18)));
    }
    c.lineWidth = 6;
    for (let x = 8; x < c.canvas.width - 12; x += 16)
      c.stroke(new Path2D("M" + x + " 42 l10 -12"));
  });
}
