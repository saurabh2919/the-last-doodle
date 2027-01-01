export interface PatternRules<Move extends string> {
  maxHazards: number;
  maxRepeat?: number;
  chains?: Partial<Record<Move, { next: Move; chance: number }>>;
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
