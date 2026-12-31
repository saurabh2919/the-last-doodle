import { ShrinkingPolygon } from "./geometry.js";
import { paint } from "../art.js";
import { drawEdgeArrows } from "../attacks/arrows.js";

// Pick a row when an attack starts so its timing stays fixed through the wave.
// Distances are in pixels, speeds in px/s and warning times in ms.
const PHASES = {
  5: {
    aimInward: true,
    gapDistance: 300,
    rainWarning: 1100,
    acceleration: 705,
    bounceSpeed: 415,
    sweepSpeed: 685,
    sweepWarning: 900,
    aimedWarning: 950,
    aimedSpacing: 100,
    aimedSpeed: 600,
    shrinkTime: 1760,
    tilt: 0,
    recovery: { dodge: 240, returned: 400, hurt: 550, beforePolygon: 520 },
  },
  4: {
    gapDistance: 310,
    rainWarning: 930,
    acceleration: 950,
    bounceSpeed: 440,
    sweepSpeed: 750,
    sweepWarning: 820,
    aimedWarning: 700,
    aimedSpacing: 75,
    aimedSpeed: 660,
    shrinkTime: 1630,
    tilt: 0,
    recovery: { dodge: 215, returned: 380, hurt: 520, beforePolygon: 480 },
  },
  3: {
    gapDistance: 320,
    rainWarning: 780,
    acceleration: 1310,
    bounceSpeed: 515,
    sweepSpeed: 880,
    sweepWarning: 740,
    aimedWarning: 450,
    aimedSpacing: 50,
    aimedSpeed: 780,
    shrinkTime: 1395,
    tilt: 0,
    recovery: { dodge: 190, returned: 365, hurt: 490, beforePolygon: 440 },
  },
  2: {
    gapDistance: 330,
    rainWarning: 660,
    acceleration: 1780,
    bounceSpeed: 555,
    sweepSpeed: 975,
    sweepWarning: 650,
    aimedWarning: 350,
    aimedSpacing: 35,
    aimedSpeed: 885,
    shrinkTime: 1280,
    tilt: 0,
    recovery: { dodge: 150, returned: 350, hurt: 460, beforePolygon: 400 },
  },
  1: {
    gapDistance: 340,
    rainWarning: 590,
    acceleration: 2250,
    bounceSpeed: 610,
    sweepSpeed: 1075,
    sweepWarning: 570,
    aimedWarning: 280,
    aimedSpacing: 25,
    aimedSpeed: 970,
    shrinkTime: 1160,
    tilt: 0.15,
    recovery: { dodge: 110, returned: 340, hurt: 430, beforePolygon: 360 },
  },
};

const MAX_HAZARDS = { 5: 4, 4: 5, 3: 7, 2: 9, 1: 11 };

// Relative weights before applying repeat and streak limits.
const WEIGHTS = {
  5: { bounce: 14, polygon: 14, rain: 18, aimed: 18, dodgeBall: 17, sweep: 19 },
  4: { bounce: 9, polygon: 9, rain: 20, aimed: 20, dodgeBall: 20, sweep: 22 },
  3: { bounce: 5, polygon: 5, rain: 21, aimed: 21, dodgeBall: 23, sweep: 25 },
  2: { bounce: 1, polygon: 1.75, rain: 22, aimed: 22, dodgeBall: 25.25, sweep: 28 },
  1: { bounce: 0.25, polygon: 0.75, rain: 21, aimed: 21, dodgeBall: 27, sweep: 30 },
};

function isPink(name) {
  return name === "bounce" || name === "polygon";
}

function createAttackPicker(random = Math.random) {
  let previous;
  let repeated = false;
  let unparryableStreak = 0;
  return function pickAttack(hp) {
    // At low HP a hazard can appear twice, but a pink target must still arrive.
    const maxHazards = MAX_HAZARDS[hp];
    const eligible = Object.entries(WEIGHTS[hp]).filter(([name]) => {
      if (isPink(name)) return name !== previous;
      if (unparryableStreak >= maxHazards) return false;
      return name !== previous || (hp <= 2 && !repeated);
    });
    const total = eligible.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = random() * total;
    for (const [name, weight] of eligible) {
      roll -= weight;
      if (roll < 0) {
        repeated = name === previous;
        previous = name;
        unparryableStreak = isPink(name) ? 0 : unparryableStreak + 1;
        return name;
      }
    }
  };
}

export const classroom = {
  phase: (hp) => PHASES[hp],
  maxHP: 5,
  createAttackPicker,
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
    lowOffsets: [-78, -26, 26, 78],
    spacingMs: 100,
  },
  rain: { texture: "rainTriangle", guide: 0x99501c, marker: 0xffca42 },
  sweep: {
    texture: "sweepRuler",
    color: 0xffca42,
    hand: -1,
    drawWarning: (g, direction) =>
      drawEdgeArrows(g, direction, 0xffca42, 0x212839),
    hitMessage: "Jump the ruler!",
  },
};

// The drill already prepares pinkStar in art.js.
export function prepareClassroomAttacks(scene) {
  paint(scene, classroom.dodgeBall.texture, 42, 42, (c) => {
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

  paint(scene, classroom.aimed.texture, 52, 20, (c) => {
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

  paint(scene, classroom.rain.texture, 44, 42, (c) => {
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

  paint(scene, classroom.sweep.texture, 176, 48, (c) => {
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
