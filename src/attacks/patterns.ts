import type { Patterns } from "../shared/interfaces/patterns.ts";

// One picker per fight. Bosses supply weights and rules for their own HP scale.
export function createPatternPicker<HP extends number>(
  { weights, rules, counters }: Patterns<string, HP>,
  random = Math.random,
) {
  let previous: string | undefined;
  let repeats = 0;
  let hazardTurns = 0;
  let paired = false;
  let rest = false;

  function record(name: string, followUp = false) {
    repeats = name === previous ? repeats + 1 : 1;
    previous = name;
    // Follow-ups affect repeat limits, but only the lead spends a turn.
    if (counters.includes(name)) hazardTurns = 0;
    else if (!followUp) hazardTurns++;
    return name;
  }

  function pick(hp: HP) {
    rest = paired;
    paired = false;
    const { maxHazards, maxRepeat = 1 } = rules(hp);
    const eligible = Object.entries(weights(hp)).filter(([name, weight]) => {
      if (weight <= 0) return false;
      if (counters.includes(name)) return name !== previous;
      if (hazardTurns >= maxHazards) return false;
      return name !== previous || repeats < maxRepeat;
    });
    let roll = random() * eligible.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [name, weight] of eligible) {
      roll -= weight;
      if (roll < 0) return record(name);
    }
    throw new Error("No eligible boss attack at " + hp + " HP");
  }

  // A ruler can share even the final hazard turn before a guaranteed counter.
  pick.sweepDelay = (hp: HP, lead: string) => {
    const { pairedSweep } = rules(hp);
    const delay = pairedSweep?.warningAfter[lead];
    if (rest || paired || !pairedSweep || delay == null ||
        random() >= pairedSweep.chance) return null;
    paired = true;
    record("sweep", true);
    return delay;
  };

  // Called once when a compatible wave starts. A reserved star replaces
  // the next random pick, including the guaranteed counter at the limit.
  pick.followUp = (hp: HP, lead: string) => {
    const { combo } = rules(hp);
    const delay = combo?.launchAfter?.[lead];
    if (rest || paired || !combo || delay == null || hazardTurns < combo.minHazards || random() >= combo.chance)
      return null;
    paired = true;
    record("bounce", true);
    return { delay, overlap: combo.overlap };
  };
  return pick;
}
