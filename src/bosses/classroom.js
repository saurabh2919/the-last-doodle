import { ShrinkingPolygon } from "./geometry.js";
import { paint } from "../art.js";
import { drawEdgeArrows } from "../attacks/arrows.js";

// Pick a row when an attack starts so its timing stays fixed through the wave.
// Distances are in pixels, speeds in px/s and warning times in ms.
const PHASES = {
  5: { aimInward: true, gapDistance: 300, rainWarning: 1100, acceleration: 600, bounceSpeed: 310, sweepSpeed: 620, sweepWarning: 900,
    aimedWarning: 950, aimedSpacing: 100, aimedSpeed: 540, shrinkTime: 1950, tilt: 0,
    recovery: { dodge: 240, returned: 400, hurt: 550, beforePolygon: 520 } },
  4: { gapDistance: 310, rainWarning: 930, acceleration: 820, bounceSpeed: 335, sweepSpeed: 680, sweepWarning: 820,
    aimedWarning: 700, aimedSpacing: 75, aimedSpeed: 600, shrinkTime: 1800, tilt: 0,
    recovery: { dodge: 215, returned: 380, hurt: 520, beforePolygon: 480 } },
  3: { gapDistance: 320, rainWarning: 780, acceleration: 1050, bounceSpeed: 355, sweepSpeed: 740, sweepWarning: 740,
    aimedWarning: 450, aimedSpacing: 50, aimedSpeed: 660, shrinkTime: 1650, tilt: 0,
    recovery: { dodge: 190, returned: 365, hurt: 490, beforePolygon: 440 } },
  2: { gapDistance: 330, rainWarning: 660, acceleration: 1450, bounceSpeed: 395, sweepSpeed: 835, sweepWarning: 650,
    aimedWarning: 350, aimedSpacing: 35, aimedSpeed: 755, shrinkTime: 1500, tilt: 0,
    recovery: { dodge: 150, returned: 350, hurt: 460, beforePolygon: 400 } },
  1: { gapDistance: 340, rainWarning: 590, acceleration: 1850, bounceSpeed: 435, sweepSpeed: 930, sweepWarning: 570,
    aimedWarning: 280, aimedSpacing: 25, aimedSpeed: 840, shrinkTime: 1350, tilt: 0.15,
    recovery: { dodge: 110, returned: 340, hurt: 430, beforePolygon: 360 } },
};

// Relative weights before excluding the previous attack.
const WEIGHTS = {
  5: { bounce: 35, polygon: 35, rain: 10, aimed: 10, sweep: 10 },
  4: { bounce: 28, polygon: 28, rain: 14, aimed: 14, sweep: 16 },
  3: { bounce: 20, polygon: 20, rain: 18, aimed: 18, sweep: 24 },
  2: { bounce: 15, polygon: 15, rain: 19, aimed: 19, sweep: 32 },
  1: { bounce: 10, polygon: 10, rain: 20, aimed: 20, sweep: 40 },
};

function createAttackPicker(random = Math.random) {
  let previous;
  let unparryableStreak = 0;
  return function pickAttack(hp) {
    // Only pink attacks can advance the fight. Limit the wait even on a bad roll.
    const eligible = Object.entries(WEIGHTS[hp]).filter(([name]) =>
      name !== previous && (unparryableStreak < 3 || name === "bounce" || name === "polygon"));
    const total = eligible.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = random() * total;
    for (const [name, weight] of eligible) {
      roll -= weight;
      if (roll < 0) {
        previous = name;
        unparryableStreak = name === "bounce" || name === "polygon" ? 0 : unparryableStreak + 1;
        return name;
      }
    }
  };
}

export const classroom = {
  phase: hp => PHASES[hp],
  maxHP: 5,
  createAttackPicker,
  shapes: { polygon: ShrinkingPolygon },
  aimed: { texture: "compassNeedle", radius: 6, color: 0xb45320, offsets: [0, -36, 36] },
  bounce: { texture: "pinkStar", warning: 500, color: 0xed5891 },
  rain: { texture: "rainTriangle", guide: 0x99501c, marker: 0xffca42 },
  sweep: {
    texture: "sweepRuler", color: 0xffca42, hand: -1,
    drawWarning: (g, direction) => drawEdgeArrows(g, direction, 0xffca42, 0x212839),
    hitMessage: "Jump the ruler!",
  },
  hints: {
    bounce: "Pink flash · Parry the star with E. Land five returns to win.",
    rain: "Striped rain! Run toward the gap and tap Shift, or draw a roof.",
    sweep: "Ruler sweep! Hold Space to jump or land on a drawn platform.",
    aimed: "Three needles! Dash clear or draw across all three paths.",
    polygon: "Dash under the raised corner! Hold a direction and tap Shift.",
    closed: "The exits are closed! Parry a pink corner with E.",
    victory: "Professor defeated!   R · Play again",
  },
};

// The drill already prepares pinkStar in art.js.
export function prepareClassroomAttacks(scene) {
  paint(scene, classroom.aimed.texture, 52, 20, c => {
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

  paint(scene, classroom.rain.texture, 44, 42, c => {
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

  paint(scene, classroom.sweep.texture, 176, 48, c => {
    c.fillStyle = "#ffca42";
    c.lineWidth = 3;
    c.fillRect(2, 2, c.canvas.width - 4, c.canvas.height - 4);
    c.strokeRect(2, 2, c.canvas.width - 4, c.canvas.height - 4);
    for (let i = 0; i <= 20; i++) {
      const x = 8 + i * 8;
      c.stroke(new Path2D('M' + x + ' 3 v' + (i % 5 ? 8 : 18)));
    }
    c.lineWidth = 6;
    for (let x = 8; x < c.canvas.width - 12; x += 16)
      c.stroke(new Path2D('M' + x + ' 42 l10 -12'));
  });
}
