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

// One picker per fight. Bosses supply weights and rules for their own HP scale.
export function createPatternPicker<HP extends number>(
  { weights, rules, counters }: Patterns<string, HP>,
  random = Math.random,
) {
  let previous: string | undefined;
  let repeats = 0;
  let hazards = 0;
  let linked = false;

  function record(name: string) {
    repeats = name === previous ? repeats + 1 : 1;
    previous = name;
    hazards = counters.includes(name) ? 0 : hazards + 1;
    return name;
  }

  function pick(hp: HP) {
    linked = false;
    const { maxHazards, maxRepeat = 1 } = rules(hp);
    const eligible = Object.entries(weights(hp)).filter(([name, weight]) => {
      if (weight <= 0) return false;
      if (counters.includes(name)) return name !== previous;
      if (hazards >= maxHazards) return false;
      return name !== previous || repeats < maxRepeat;
    });
    let roll = random() * eligible.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [name, weight] of eligible) {
      roll -= weight;
      if (roll < 0) return record(name);
    }
    throw new Error("No eligible boss attack at " + hp + " HP");
  }

  // A clean dodge can lead straight into another warning. Keep sequences
  // to two moves and never spend a guaranteed counter on an extra hazard.
  pick.afterDodge = (hp: HP) => {
    const { chains, maxHazards } = rules(hp);
    const chain = previous === undefined ? undefined : chains?.[previous];
    if (linked || !chain || hazards >= maxHazards || random() >= chain.chance)
      return null;
    linked = true;
    return record(chain.next);
  };

  // Called once when a compatible wave starts. A reserved star replaces
  // the next random pick, including the guaranteed counter at the limit.
  pick.followUp = (hp: HP, lead: string) => {
    const { combo } = rules(hp);
    const delay = combo?.launchAfter?.[lead];
    if (linked || !combo || delay == null || hazards < combo.minHazards || random() >= combo.chance)
      return null;
    record("bounce");
    return { delay, overlap: combo.overlap };
  };
  return pick;
}
