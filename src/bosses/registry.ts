import type { Boss, BossScene } from "../shared/interfaces/boss.ts";
import type { ClassroomHP } from "./classroom.ts";
import { Professor } from "./professor.ts";

type BossConstructor<HP extends number> = new (scene: BossScene) => Boss<HP>;

export const bosses = {
  professor: Professor satisfies BossConstructor<ClassroomHP>,
};
export type BossId = keyof typeof bosses;
