export interface PatternRules<Move extends string> {
  maxHazards: number;
  maxRepeat?: number;
  pairedSweep?: { chance: number; warningAfter: Partial<Record<Move, number>> };
  combo?: {
    minHazards: number;
    chance: number;
    launchAfter: Partial<Record<Move, number>>;
    overlap?: boolean;
  };
}

export interface Patterns<Move extends string, HP extends number = number> {
  weights(hp: HP): Record<Move, number>;
  rules(hp: HP): PatternRules<Move>;
  counters: readonly Move[];
}
