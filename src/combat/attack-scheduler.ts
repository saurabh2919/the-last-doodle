import type { AttackScene, AttackSet, Wave } from "../shared/interfaces/attacks.ts";
import type { Boss } from "../shared/interfaces/boss.ts";
import type { Combat } from "./combat.ts";

type Aim = { x: number };

function bounceStyle(attacks: AttackSet, name: string) {
  if (name === "bounce" || name === "dodgeBall") return attacks[name];
}

function shotWarning(boss: Boss, name: string) {
  const style = bounceStyle(boss.attacks, name);
  return style ? boss.attacks.phase(boss.health.hp).ballWarning ?? style.warning : 0;
}

// One scheduler per duel. The shared shot carries the sprite and flight state.
export class AttackScheduler {
  side = 0;
  nextShot = 0;
  wave: Wave | null = null;
  sweepAt: number | null = null;
  followUp: { deadline: number; overlap?: boolean; aim?: Aim } | null = null;
  pickAttack: ReturnType<AttackSet["createAttackPicker"]> | null = null;
  nextAttack: string | null = null;

  readonly scene;
  readonly shot;
  readonly waves;

  constructor(scene: AttackScene, shot: Combat, waves: Record<string, Wave>) {
    this.scene = scene;
    this.shot = shot;
    this.waves = waves;
    this.reset();
  }

  reset() {
    this.clearWave();
    this.side = 0;
    this.followUp = null;
    this.pickAttack = null;
    this.nextAttack = null;
    this.nextShot = Infinity;
  }

  clearWave() {
    if (this.sweepAt !== null) this.waves.sweep.reset();
    this.sweepAt = null;
    this.wave?.reset();
    this.wave = null;
  }

  interrupt(now: number, alive: boolean) {
    const pending = this.followUp;
    this.followUp = null;
    this.side = 0;
    const { boss } = this.scene;
    boss.windUp(0);
    this.clearWave();
    if (!alive) return;
    // Preserve the guaranteed counter if the lead hit before the star fired.
    if (pending) {
      this.nextAttack = "bounce";
      this.nextShot = now + boss.attacks.phase(boss.health.hp).recovery.hurt + shotWarning(boss, "bounce");
    } else this.schedule(now, "hurt");
  }

  start(now: number) {
    const boss = this.scene.boss;
    this.pickAttack = boss.attacks.createAttackPicker();
    this.nextAttack = this.pickAttack(boss.health.hp);
    const warning = shotWarning(boss, this.nextAttack);
    this.nextShot = now + (warning ? 450 + warning : 950);
  }

  schedule(now: number, outcome: "dodge" | "returned" | "hurt") {
    const { attacks, health } = this.scene.boss;
    if (!health.hp || this.scene.previewHit || !this.pickAttack) return;
    const next = this.pickAttack(health.hp);
    this.nextAttack = next;
    // nextShot is the launch deadline for a bounce and the warning start for waves.
    const { recovery } = attacks.phase(health.hp);
    const pause = next === "polygon"
      ? Math.max(recovery[outcome], recovery.beforePolygon ?? 0)
      : recovery[outcome];
    this.nextShot = now + pause + shotWarning(this.scene.boss, next);
  }

  fireShot(now: number, target: Aim, name: string, deadline: number, hold = false) {
    const boss = this.scene.boss;
    const style = bounceStyle(boss.attacks, name);
    if (!style) throw new Error("Unknown shot " + name);
    const until = deadline - now;
    const warning = shotWarning(boss, name);
    if (until > warning) return false;
    // Keep the firing hand fixed for the whole warning.
    if (!this.side) this.side = target.x < boss.sprite.x ? -1 : 1;
    if (until > 0 || hold) {
      boss.windUp(1 - Math.max(0, until) / warning, this.side, style.color, style.dodgeOnly);
      return false;
    }
    boss.windUp(0);
    if (name === "dodgeBall") {
      this.shot.feedback.setText("");
      this.wave = this.waves.dodgeBall;
      this.wave.start(now, target.x, this.side);
    } else {
      this.shot.attack!.launch(this.shot, target, this.side);
    }
    this.side = 0;
    return true;
  }

  pairSweep(name: string, release: number) {
    const delay = this.pickAttack?.sweepDelay?.(this.scene.boss.health.hp, name);
    if (delay != null) this.sweepAt = release + delay;
  }

  advance(now: number, dt: number, target: Aim, reach: number) {
    const wave = this.wave;
    const contact = wave?.advance(now, dt, reach) ?? null;
    if (wave && !wave.active) this.wave = null;

    // The lead can disappear early (for example, into a shield). Keep
    // the turn open until the ruler has also crossed the whole page.
    if (this.sweepAt !== null) {
      const sweep = this.waves.sweep;
      if (now < this.sweepAt) return contact;
      if (!sweep.active) sweep.start(now, target.x);
      const bar = sweep.advance(now, dt, reach);
      if (!sweep.active) {
        this.sweepAt = null;
        if (!this.wave) this.schedule(now, "dodge");
      }
      if (bar) {
        const { x, y } = this.scene.body.center;
        if (Math.hypot(bar.x - x, bar.y - y) <= reach) return bar;
      }
      return contact;
    }

    // Keep the star and its lead on one turn. Only the star schedules
    // the next turn, even if a roof clears the lead early.
    if (this.followUp) {
      const { deadline, overlap, aim } = this.followUp;
      if (this.fireShot(now, aim ?? target, "bounce", deadline, !!this.wave && !overlap))
        this.followUp = null;
      return contact;
    }
    if (this.shot.ball.visible) return contact;
    if (wave) {
      if (!wave.active) {
        this.schedule(now, wave.hit ? "hurt" : "dodge");
        this.shot.feedback.setText("");
      }
      return contact;
    }

    const boss = this.scene.boss;
    const next = this.nextAttack;
    if (!next || !this.pickAttack) return null;
    if (bounceStyle(boss.attacks, next)) {
      if (this.fireShot(now, target, next, this.nextShot) && next === "dodgeBall")
        this.pairSweep(next, now);
    } else if (now >= this.nextShot) {
      this.shot.feedback.setText("");
      this.wave = this.waves[next];
      this.wave.start(now, target.x);
      if (next === "aimed" || next === "rain") this.pairSweep(next, this.wave.release ?? now);
      const follow = this.pickAttack.followUp?.(boss.health.hp, next);
      if (follow && this.wave.release !== undefined) {
        this.followUp = {
          deadline: this.wave.release + follow.delay,
          overlap: follow.overlap,
          aim: next === "rain" || next === "sweep"
            ? boss.attacks[next].followUpTarget?.(this.wave) : undefined,
        };
      }
    }
    return null;
  }
}
