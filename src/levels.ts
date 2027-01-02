import { WIDTH, HEIGHT, FLOOR } from "./shared/constants/arena.ts";
import { PRACTICE_GOAL } from "./shared/constants/parry.ts";

import type { Level, Platform } from "./shared/interfaces/level.ts";

const ledges: Platform[] = [
  [0, FLOOR, WIDTH],
  [307, FLOOR - 110, 190],
];

// Keep menu data independent of Phaser so the title can use it too.
export const levels = {
  tutorial: {
    name: "Opening tutorial",
    title: "First strokes",
    href: "./play.html?drill=tutorial",
    height: HEIGHT,
    layout: ledges.slice(0, 1),
    instructions: "Follow the lessons. Press Escape to pause, R to restart or choose Main menu to leave.",
  },
  course: {
    name: "Star course",
    title: "Training",
    href: "./play.html",
    height: HEIGHT,
    layout: ledges,
    instructions: "Collect four stars in order. Walk, jump, draw platforms and dash from a drawn line.",
  },
  parry: {
    name: "Parry practice",
    title: "Training",
    href: "./play.html?drill=parry",
    height: HEIGHT,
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
} satisfies Record<string, Level>;

export type LevelId = keyof typeof levels;

function isLevelId(id: string | null | undefined): id is LevelId {
  return id != null && Object.hasOwn(levels, id);
}

export function selectLevel(params: URLSearchParams): Level {
  const arena = params.get("arena");
  const level: Level | undefined = isLevelId(arena) ? levels[arena] : undefined;
  if (level?.boss) return level;
  if (params.get("drill") === "tutorial") return levels.tutorial;
  return params.get("drill") === "parry" ? levels.parry : levels.course;
}

export function setupLevelLinks() {
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-level]")) {
    const id = link.dataset.level;
    if (!isLevelId(id)) throw new Error("Unknown level link: " + id);
    link.href = levels[id].href;
  }
}
