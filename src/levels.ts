import type { BossId } from "./bosses/registry.ts";
import { WIDTH, HEIGHT, FLOOR } from "./arena.js";
import { PRACTICE_GOAL } from "./parry.ts";

type Platform = [x: number, y: number, width: number];

const ledges: Platform[] = [
  [0, 472, WIDTH],
  [202, 362, 182],
  [463, 252, 165],
  [712, 152, 166],
];

// Keep menu data independent of Phaser so the title can use it too.
export interface Level {
  name: string;
  title: string;
  href: string;
  height: number;
  layout: Platform[];
  instructions: string;
  boss?: BossId;
}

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
} satisfies Record<string, Level>;

export type LevelId = keyof typeof levels;

function isLevelId(id: string | null | undefined): id is LevelId {
  return id != null && Object.hasOwn(levels, id);
}

export function selectLevel(params: URLSearchParams): Level {
  const arena = params.get("arena");
  const level: Level | undefined = isLevelId(arena) ? levels[arena] : undefined;
  if (level?.boss) return level;
  return params.get("drill") === "parry" ? levels.parry : levels.course;
}

export function setupLevelLinks() {
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-level]")) {
    const id = link.dataset.level;
    if (!isLevelId(id)) throw new Error("Unknown level link: " + id);
    link.href = levels[id].href;
  }
}
