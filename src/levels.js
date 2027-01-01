import { WIDTH, HEIGHT, FLOOR } from "./arena.js";
import { PRACTICE_GOAL } from "./parry.js";

const ledges = [
  [0, 472, WIDTH],
  [202, 362, 182],
  [463, 252, 165],
  [712, 152, 166],
];

// Keep menu data independent of Phaser so the title can use it too.
/** @typedef {{name: string, title: string, href: string, height: number, layout: number[][], instructions: string, boss?: string}} Level */
/** @type {Record<string, Level>} */
export const levels = {
  course: {
    name: "Star course",
    title: "Training",
    href: "./play.html",
    height: 540,
    layout: ledges,
    instructions: "Training page. Jump between notebook platforms to collect three stars.",
  },
  parry: {
    name: "Parry practice",
    title: "Training",
    href: "./play.html?drill=parry",
    height: 540,
    layout: ledges.slice(0, 1),
    instructions: `Tap E just before contact to reflect ${PRACTICE_GOAL} pink stars. Drag to draw shields against stripes. Horizontal lines are platforms.`,
  },
  classroom: {
    name: "Boss arena",
    title: "Forgotten Classroom",
    href: "./play.html?arena=classroom",
    height: HEIGHT,
    layout: [[0, FLOOR, WIDTH]],
    boss: "professor",
    instructions: "Press Escape to pause. Parry pink stars with E. Dash clear of the blue X volley. Shields cannot stop it. Dodge striped triangles or draw a roof. Jump the ruler. Dodge or shield against needles. Parry the pink polygon corners. Land five returns to win.",
  },
};

export function selectLevel(params) {
  const arena = params.get("arena");
  if (Object.hasOwn(levels, arena) && levels[arena].boss) return levels[arena];
  return params.get("drill") === "parry" ? levels.parry : levels.course;
}

export function setupLevelLinks() {
  for (const link of document.querySelectorAll("a[data-level]")) {
    link.href = levels[link.dataset.level].href;
  }
}
