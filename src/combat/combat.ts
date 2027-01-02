import type { GameScene } from "../shared/interfaces/scene.ts";
import type { AttackScene, Shape, Wave } from "../shared/interfaces/attacks.ts";
import type { Point } from "../shared/interfaces/geometry.ts";
import { ParryResult } from "../shared/enums/parry-result.ts";
import { AimedShot } from "../attacks/aimed.ts";
import { GroundSweep } from "../attacks/sweep.ts";
import { LaneRain } from "../attacks/rain.ts";
import { BouncingShot, BouncingVolley } from "../attacks/bounce.ts";

import { ParryDrill } from "../practice/parry-drill.ts";
import { HEIGHT, WIDTH } from "../shared/constants/arena.ts";
import { AttackScheduler } from "./attack-scheduler.ts";
import { Parry } from "../parry.ts";
import { ACTIVE_MS, RADIUS, PRACTICE_GOAL } from "../shared/constants/parry.ts";

function isDuel(scene: GameScene): scene is GameScene & AttackScene {
  return !!scene.boss;
}

function isShape(wave?: Wave | null): wave is Shape {
  return !!wave && "kind" in wave;
}

const BALL = 18;
const impacts = {
  parry: { color: 0x188571, particles: 15 },
  perfect: { color: 0xe69b00, particles: 30 },
  broken: { color: 0xd53732, particles: 20 },
};

export type TrainingOutcome = "dodged" | "blocked" | "hit" | "parried";

export class Combat {
  score = 0;
  ink = 0;
  flashUntil = 0;
  vx = 0;
  vy = 0;
  striped = false;
  returning = false;
  flash: keyof typeof impacts = ParryResult.Parry;
  readonly attack?: BouncingShot;
  readonly rain?: LaneRain;
  readonly sweep?: GroundSweep;
  readonly aimed?: AimedShot;
  readonly scheduler?: AttackScheduler;

  readonly scene;
  readonly drill?: ParryDrill;
  readonly parry;
  readonly ring;
  readonly trail;
  readonly ball;
  readonly feedback;

  constructor(scene: GameScene, drill: boolean) {
    this.scene = scene;
    if (drill) this.drill = new ParryDrill(scene);
    this.parry = new Parry();
    this.ring = scene.add.graphics();
    this.trail = scene.add.graphics();
    if (isDuel(scene)) {
      this.attack = new BouncingShot(scene.boss, BALL);
      this.rain = new LaneRain(scene, BALL);
      this.sweep = new GroundSweep(scene);
      this.aimed = scene.boss.attacks.aimed ? new AimedShot(scene) : undefined;
      const waves: Record<string, Wave> = { rain: this.rain, sweep: this.sweep };
      if (this.aimed) waves.aimed = this.aimed;
      if (scene.boss.attacks.dodgeBall)
        waves.dodgeBall = new BouncingVolley(scene, BALL);
      for (const [name, Shape] of Object.entries(scene.boss.attacks.shapes ?? {}))
        waves[name] = new Shape(scene);
      this.scheduler = new AttackScheduler(scene, this, waves);
    }
    this.ball = scene.add.image(0, 0, this.attack?.style.texture ?? "pinkStar");
    this.feedback = scene.add.text(480, 172, "", {
      fontFamily: "Georgia", fontStyle: "bold italic", fontSize: "28px", color: "#212839"
    }).setOrigin(0.5);
    if (this.attack) this.feedback.setPosition(262, 104).setFontSize(26);
    // GamePage.resetRun initializes combat after boss health is ready.
  }

  reset() {
    this.parry.reset();
    this.score = this.ink = 0;
    this.striped = false;
    this.drill?.reset(this.scene.playTime);
    this.returning = false;
    this.scheduler?.reset();
    this.ball.setVisible(false);
    this.feedback.setText("");
    this.ring.clear();
    this.trail.clear();
    this.flashUntil = 0;
  }

  fireTrainingShot(sx: number, sy: number, x: number, y: number, striped: boolean) {
    const length = Math.hypot(x - sx, y - sy);
    this.vx = (x - sx) / length;
    this.vy = (y - sy) / length;
    this.striped = striped;
    this.ball.setTexture(this.striped ? "striped" : "pinkStar")
      .setPosition(sx, sy).setVisible(true);
    this.returning = false;
    this.feedback.setText(this.striped ? "Block or dodge!" : "");
  }

  impact(result: keyof typeof impacts, x: number, y: number, now: number, projectile: Point) {
    // Project the incoming direction onto the ring, even on a late frame.
    const angle = Math.atan2(projectile.y - y, projectile.x - x);
    this.scene.impactDust(impacts[result].particles,
      x + RADIUS * Math.cos(angle), y + RADIUS * Math.sin(angle), angle);
    this.flash = result;
    this.flashUntil = now + 170;
  }

  drawRing(now: number, x: number, y: number) {
    const started = this.parry.started;
    const active = started !== null;
    const flashing = !active && now < this.flashUntil;
    if (!active && !flashing) return;

    const color = flashing ? impacts[this.flash].color : 0x212839;
    const remaining = (this.flashUntil - now) / 170;
    if (flashing && this.flash === ParryResult.Broken) {
      // A red circle opens into separated arcs as it fades.
      const gap = (1 - remaining) * 0.36;
      this.ring.lineStyle(4, color, remaining);
      for (let i = 0; i < 6; i++) {
        const start = i * Math.PI / 3;
        this.ring.beginPath();
        this.ring.arc(x, y, RADIUS + 24 * gap, start + gap, start + Math.PI / 3 - gap);
        this.ring.strokePath();
      }
      return;
    }
    const alpha = started === null ? remaining : Math.min(1, (ACTIVE_MS - (now - started)) / 45);
    this.ring.lineStyle(4, color, alpha).strokeCircle(x, y, RADIUS);
    this.ring.lineStyle(1.5, color, alpha).strokeEllipse(x + 1, y - 1, 115, 106);
  }

  update(now: number, dt: number, pressed: boolean): TrainingOutcome | undefined {
    let outcome: TrainingOutcome | undefined;
    const { body, dust, counter, hint } = this.scene;
    const { x, y } = body.center;
    const p = this.parry;
    this.ring.clear();
    this.trail.clear();
    const practiceShot = this.drill?.advance(now, dt, BALL);
    const ball = practiceShot?.ball ?? this.ball;
    const striped = practiceShot?.striped ?? this.striped;
    const returning = practiceShot?.returning ?? this.returning;

    const { scheduler } = this;
    const { boss, previewHit } = this.scene;
    const reach = p.prepare(now, pressed);
    let hazard = scheduler && boss && boss.health.hp && !previewHit && (!ball.visible || scheduler.wave)
      ? scheduler.advance(now, dt, body.center, reach) : null;

    if (!this.drill && ball.visible) {
      let finished;
      if (this.attack) {
        finished = this.attack.advance(this, dt, body.center);
      } else {
        const travel = (this.returning ? 780 : 310) * Math.min(dt, 50) / 1000;
        ball.x += this.vx * travel;
        ball.y += this.vy * travel;
        finished = ball.x < -20 || ball.x > WIDTH + 20 || ball.y < -20 || ball.y > HEIGHT + 20;
      }
      if (finished) {
        ball.setVisible(false);
        if (scheduler) {
          scheduler.clearWave();
          hazard = null;
          scheduler.schedule(now, this.returning ? "returned" : "dodge");
        }
        if (this.striped) {
          this.feedback.setText("Dodged!");
          outcome = "dodged";
        }
        if (boss) this.feedback.setText("");
        if (boss && !boss.health.hp) return;
      } else {
        this.trail.lineStyle(4, this.returning ? impacts[this.flash].color : this.striped ? 0x212839 : this.attack?.style.color ?? 0xed5891, 0.7)
          .lineBetween(ball.x, ball.y, ball.x - 48*this.vx, ball.y - 48*this.vy);
      }
    }

    if (!this.drill && ball.visible && this.striped && this.scene.drawing?.blocks(ball, BALL)) {
      ball.setVisible(false);
      this.trail.clear();
      this.feedback.setText("Blocked!");
      outcome = "blocked";
    }

    // A distant lead must not mask the star. A stripe touching the ring
    // still breaks a parry, including on the frame the star arrives.
    if (hazard && ball.visible && Math.hypot(hazard.x - x, hazard.y - y) > reach + (scheduler?.wave?.radius ?? 0))
      hazard = null;
    const sweeping = hazard && this.sweep && hazard === this.sweep.contact;
    const projectile = hazard || ball;
    const shape = isShape(scheduler?.wave) ? scheduler.wave : null;
    const volley = scheduler?.wave instanceof BouncingVolley ? scheduler.wave : null;
    const incoming = volley ?? (this.aimed?.active ? this.aimed : null);
    const unparryable = shape ? hazard === shape.edge : !!hazard || striped;
    const distance = (hazard || (ball.visible && !returning)) && !this.scene.hit.protected(now)
      ? Math.hypot(projectile.x - x, projectile.y - y) : Infinity;
    const result = p.resolve(now, distance, unparryable, hazard ? (sweeping ? 0 : scheduler?.wave?.radius ?? 0) : BALL);
    if (result && result !== ParryResult.Hit) this.impact(result, x, y, now, projectile);
    if (result === ParryResult.Hit || result === ParryResult.Broken) {
      outcome = "hit";
      if (scheduler && scheduler.sweepAt !== null && this.sweep) {
        this.scene.hit.begin(now, sweeping ? this.sweep.direction : incoming?.vx ?? 0,
          sweeping ? 0 : incoming?.vy ?? 1);
        scheduler.interrupt(now, !!this.scene.health?.hp);
        this.feedback.setText(sweeping ? this.sweep.style.hitMessage : "Dodge first!");
      } else if (scheduler?.followUp || (scheduler?.wave && ball.visible)) {
        // A paired attack costs at most one heart.
        this.scene.hit.begin(now, sweeping ? this.sweep.direction : hazard ? 0 : this.vx,
          sweeping ? 0 : hazard ? 1 : this.vy);
        scheduler.interrupt(now, !!this.scene.health?.hp);
        ball.setVisible(false);
        this.trail.clear();
        this.feedback.setText(hazard ? "Dodge first!" : "Missed!");
      } else if (shape && hazard && scheduler) {
        const length = distance || 1;
        this.scene.hit.begin(now, (x - hazard.x) / length, (y - hazard.y) / length);
        scheduler.clearWave();
        scheduler.schedule(now, "hurt");
        this.feedback.setText(unparryable ? "Avoid the stripes!" : "Parry pink!");
      } else if (scheduler && incoming) {
        this.scene.hit.begin(now, incoming.vx, incoming.vy);
        scheduler.clearWave();
        scheduler.schedule(now, "hurt");
        this.feedback.setText(volley ? "Dodge the X!" : "Block or dodge!");
      } else if (sweeping) {
        // Keep sliding past Scribble, dealing at most one hit per sweep.
        this.sweep.hit = true;
        this.scene.hit.begin(now, this.sweep.direction, 0);
        this.feedback.setText(this.sweep.style.hitMessage);
        if (!this.scene.health?.hp) this.sweep.reset();
      } else {
        if (!hazard) ball.setVisible(false);
        else if ("setVisible" in hazard && typeof hazard.setVisible === "function") hazard.setVisible(false);
        if (!hazard && scheduler) scheduler.schedule(now, "hurt");
        if (practiceShot) {
          this.drill?.clear(now + 1100);
          this.trail.clear();
        }
        this.scene.hit.begin(now, hazard ? 0 : practiceShot?.vx ?? this.vx, hazard ? 1 : practiceShot?.vy ?? this.vy);
        this.feedback.setText(unparryable ? "Dodge stripes!" : now < p.readyAt ? "Too early!" : "Missed!");
        if (hazard && !this.scene.health?.hp) this.rain?.reset();
      }
      if (result === ParryResult.Hit) dust.explode(10, x, y);
    } else if (result) {
      if (practiceShot) {
        practiceShot.vx *= -1;
        practiceShot.vy *= -1;
        practiceShot.returning = true;
      } else if (shape && scheduler && boss && hazard) {
        // Reuse the normal homing return. Damage still requires contact with the boss.
        ball.setTexture(boss.attacks.bounce.texture).setPosition(hazard.x, hazard.y).setVisible(true);
        shape.breakApart();
        scheduler.wave = null;
      } else {
        scheduler?.clearWave();
        this.vx *= -1;
        this.vy *= -1;
      }
      if (!practiceShot) this.returning = true;
      outcome = "parried";
      this.score++;
      if (this.drill && this.score === PRACTICE_GOAL) {
        this.drill.clear(Infinity);
        this.trail.clear();
      }
      this.ink = Math.min(100, this.ink + (result === ParryResult.Perfect ? 50 : 34));
      this.feedback.setText(result === ParryResult.Perfect ? "Perfect!" : "Parried!");
    }

    this.drawRing(now, x, y);
    // A bouncing star can travel farther than its straight-line distance to the ring.
    const cueDistance = boss ? 114 : 126;
    const cue = !result && !unparryable && ball.visible && !returning &&
      distance < cueDistance && now >= p.readyAt && p.started === null;
    if (cue) this.feedback.setText("E").setColor("#bd285a");
    else if (this.feedback.text === "E") this.feedback.setText("");
    if (!cue) this.feedback.setColor("#212839");
    if (!this.drill) return outcome;
    counter.setText(this.score + " / " + PRACTICE_GOAL + " PARRIES    INK " + this.ink + "%");
    hint.setText(this.scene.drawing?.message || (this.score >= PRACTICE_GOAL ? "Page complete!   Press R to try again."
      : striped && ball.visible ? "Drag a shield across the striped shot’s path or dodge!"
      : now < p.readyAt ? "Recovering…"
      : p.started !== null ? "Parry active"
      : this.ink >= 2 ? "Drag to draw. Level lines support you for 3 seconds."
      : "Tap E just before contact to earn ink."));
  }
}
