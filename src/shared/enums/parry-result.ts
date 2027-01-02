export const ParryResult = {
  Perfect: "perfect",
  Parry: "parry",
  Broken: "broken",
  Hit: "hit",
} as const;

export type ParryResult = typeof ParryResult[keyof typeof ParryResult];
