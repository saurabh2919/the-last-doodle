import { AimedShot } from "./attacks/aimed.js";
import { GroundSweep } from "./attacks/sweep.js";
import { LaneRain } from "./attacks/rain.js";
import { BouncingShot, BouncingVolley } from "./attacks/bounce.js";

export const PRACTICE_GOAL = 10;

// Times are milliseconds. Cooldown starts when the attempt resolves.
export const RADIUS = 55;
const ACTIVE = 200, PERFECT = 80, MISS_LOCK = 600, HIT_LOCK = 150;
const BALL = 18, BODY = 29;

function bounceStyle(attacks, name) {
  if (name === "bounce" || name === "dodgeBall") return attacks[name];
}

const impacts = {
  parry: { color: 0x188571, particles: 15 },
  perfect: { color: 0xe69b00, particles: 30 },
  broken: { color: 0xd53732, particles: 20 },
};

export class Parry {
  reset() {
    this.started = null;
    this.readyAt = 0;
  }

  prepare(now, pressed) {
    if (this.started !== null && now - this.started >= ACTIVE) {
      this.readyAt = this.started + ACTIVE + MISS_LOCK;
      this.started = null;
    }
    if (pressed && now >= this.readyAt && this.started === null)
      this.started = now;

    return this.started === null ? BODY : RADIUS;
  }

  resolve(now, distance, unparryable, radius) {
    // Test the outer ring before the body, independent of facing.
    if (this.started !== null && distance <= RADIUS + radius) {
      const perfect = now - this.started < PERFECT;
      this.started = null;
      if (unparryable) {
        this.readyAt = now + MISS_LOCK;
        return "broken";
      }
      this.readyAt = now + (perfect ? 0 : HIT_LOCK);
      return perfect ? "perfect" : "parry";
    }
    if (distance <= BODY + radius) return "hit";
  }
}

export class Practice {
  constructor(scene, drill) {
    this.scene = scene;
    this.drill = drill;
    this.parry = new Parry();
    this.ring = scene.add.graphics();
    this.trail = scene.add.graphics();
    if (scene.boss) {
      this.attack = new BouncingShot(scene.boss, BALL);
      this.rain = new LaneRain(scene, BALL);
      this.sweep = new GroundSweep(scene);
      this.aimed = scene.boss.attacks.aimed ? new AimedShot(scene) : null;
      this.waves = { rain: this.rain, sweep: this.sweep, aimed: this.aimed };
      if (scene.boss.attacks.dodgeBall)
        this.waves.dodgeBall = new BouncingVolley(scene, BALL);
      for (const [name, Shape] of Object.entries(scene.boss.attacks.shapes ?? {}))
        this.waves[name] = new Shape(scene);
    }
    this.ball = scene.add.image(0, 0, this.attack?.style.texture ?? "pinkStar");
    this.feedback = scene.add.text(480, 172, "", {
      font: "bold italic 36px Georgia", color: "#212839"
    }).setOrigin(0.5);
    if (this.attack) this.feedback.setPosition(262, 104).setFontSize(26);
    // GamePage.resetRun initializes practice after boss health is ready.
  }

  reset() {
    this.parry.reset();
    this.score = this.ink = this.turn = 0;
    this.shots = 0;
    this.striped = false;
    this.nextShot = this.scene.time.now + 950;
    this.returning = false;
    this.wave?.reset();
    this.wave = null;
    const boss = this.scene.boss;
    if (boss) {
      this.pickAttack = boss.attacks.createAttackPicker();
      this.nextAttack = this.pickAttack(boss.health.hp);
    }
    this.side = 0;
    this.ball.setVisible(false);
    this.feedback.setText("");
    this.ring.clear();
    this.trail.clear();
    this.flashUntil = 0;
  }

  launch(x, y) {
    const sources = [[918, 436], [91, 436], [480, 108]];
    let sx, sy, length;
    do {
      [sx, sy] = sources[this.turn++ % sources.length];
      length = Math.hypot(x - sx, y - sy);
    } while (length < 260);
    this.vx = (x - sx) / length;
    this.vy = (y - sy) / length;
    this.striped = this.shots++ % 4 === 1;
    this.ball.setTexture(this.striped ? "striped" : "pinkStar")
      .setPosition(sx, sy).setVisible(true);
    this.returning = false;
    this.feedback.setText(this.striped ? "Block or dodge!" : "");
  }

  scheduleBoss(now, outcome) {
    const { attacks, health } = this.scene.boss;
    if (!health.hp) return;
    const next = this.pickAttack(health.hp);
    this.nextAttack = next;
    // nextShot is the launch deadline for a bounce and the warning start for waves.
    const { recovery } = attacks.phase(health.hp);
    const pause = next === "polygon"
      ? Math.max(recovery[outcome], recovery.beforePolygon ?? 0)
      : recovery[outcome];
    this.nextShot = now + pause + (bounceStyle(attacks, next)?.warning ?? 0);
  }

  bossTurn(now, dt, target, reach) {
    const boss = this.scene.boss;
    const wave = this.wave;
    if (wave) {
      const contact = wave.advance(now, dt, reach);
      if (!wave.active) {
        this.wave = null;
        this.scheduleBoss(now, wave.hit ? "hurt" : "dodge");
        this.feedback.setText("");
      }
      return contact;
    }
    const until = this.nextShot - now;
    const next = this.nextAttack;
    const bounce = bounceStyle(boss.attacks, next);
    if (bounce) {
      if (until > bounce.warning) return null;
      // Keep the firing hand fixed throughout the warning, even if Scribble dashes.
      if (!this.side) this.side = target.x < boss.sprite.x ? -1 : 1;
      boss.windUp(until > 0 ? 1 - until / bounce.warning : 0, this.side, bounce.color, bounce.dodgeOnly);
      if (until > 0) return null;
      if (next === "dodgeBall") {
        this.feedback.setText("");
        this.wave = this.waves.dodgeBall;
        this.wave.start(now, target.x, this.side);
      } else {
        this.attack.launch(this, target, this.side);
      }
      this.side = 0;
    } else {
      if (until > 0) return null;
      this.feedback.setText("");
      this.wave = this.waves[next];
      this.wave.start(now, target.x);
    }
    return null;
  }

  impact(result, x, y, now, projectile) {
    // Project the incoming direction onto the ring, even on a late frame.
    const angle = Math.atan2(projectile.y - y, projectile.x - x);
    this.scene.impactDust(impacts[result].particles,
      x + RADIUS * Math.cos(angle), y + RADIUS * Math.sin(angle), angle);
    this.flash = result;
    this.flashUntil = now + 170;
  }

  drawRing(now, x, y) {
    const active = this.parry.started !== null;
    const flashing = !active && now < this.flashUntil;
    if (!active && !flashing) return;

    const color = flashing ? impacts[this.flash].color : 0x212839;
    const remaining = (this.flashUntil - now) / 170;
    if (flashing && this.flash === "broken") {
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
    const alpha = flashing ? remaining : Math.min(1, (ACTIVE - (now - this.parry.started)) / 45);
    this.ring.lineStyle(4, color, alpha).strokeCircle(x, y, RADIUS);
    this.ring.lineStyle(1.5, color, alpha).strokeEllipse(x + 1, y - 1, 115, 106);
  }

  update(now, dt, pressed) {
    const { body, dust, counter, hint } = this.scene;
    const { x, y } = body.center;
    const ball = this.ball;
    const p = this.parry;
    this.ring.clear();
    this.trail.clear();
    if (this.drill && !ball.visible && now >= this.nextShot && this.score < PRACTICE_GOAL)
      this.launch(x, y);

    const { boss, previewHit } = this.scene;
    const reach = p.prepare(now, pressed);
    const hazard = boss && boss.health.hp && !ball.visible && !previewHit
      ? this.bossTurn(now, dt, body.center, reach) : null;

    if (ball.visible) {
      let finished;
      if (this.attack) {
        finished = this.attack.advance(this, dt, body.center);
      } else {
        const travel = (this.returning ? 780 : 310) * Math.min(dt, 50) / 1000;
        ball.x += this.vx * travel;
        ball.y += this.vy * travel;
        finished = ball.x < -20 || ball.x > 980 || ball.y < -20 || ball.y > 560;
      }
      if (finished) {
        ball.setVisible(false);
        if (boss) this.scheduleBoss(now, this.returning ? "returned" : "dodge");
        else this.nextShot = now + 500;
        if (this.striped) this.feedback.setText("Dodged!");
        if (boss) this.feedback.setText(boss.health.hp ? "" : "Page complete!");
      } else {
        this.trail.lineStyle(4, this.returning ? impacts[this.flash].color : this.striped ? 0x212839 : this.attack?.style.color ?? 0xed5891, 0.7)
          .lineBetween(ball.x, ball.y, ball.x - 48*this.vx, ball.y - 48*this.vy);
      }
    }

    if (ball.visible && this.striped && this.scene.drawing?.blocks(ball, BALL)) {
      ball.setVisible(false);
      this.trail.clear();
      this.feedback.setText("Blocked!");
      this.nextShot = now + 1100;
    }

    // Resolve the nearest live projectile once per frame, including a whole rain wave.
    const sweeping = this.sweep?.active;
    const projectile = hazard || ball;
    const shape = this.wave?.kind ? this.wave : null;
    const blue = this.wave instanceof BouncingVolley;
    const unparryable = shape ? hazard === shape.edge : !!hazard || this.striped;
    const distance = (hazard || (ball.visible && !this.returning)) && !this.scene.hit.protected(now)
      ? Math.hypot(projectile.x - x, projectile.y - y) : Infinity;
    const result = p.resolve(now, distance, unparryable, sweeping ? 0 : this.wave?.radius ?? BALL);
    if (impacts[result]) this.impact(result, x, y, now, projectile);
    if (result === "hit" || result === "broken") {
      if (shape) {
        const length = distance || 1;
        this.scene.hit.begin(now, (x - hazard.x) / length, (y - hazard.y) / length);
        shape.reset();
        this.wave = null;
        this.scheduleBoss(now, "hurt");
        this.feedback.setText(unparryable ? "Avoid the stripes!" : "Parry pink!");
      } else if (blue || this.aimed?.active) {
        this.scene.hit.begin(now, this.wave.vx, this.wave.vy);
        this.wave.reset();
        this.wave = null;
        this.scheduleBoss(now, "hurt");
        this.feedback.setText(blue ? "Dodge the X!" : "Block or dodge!");
      } else if (sweeping) {
        // Keep sliding past Scribble, dealing at most one hit per sweep.
        this.sweep.hit = true;
        this.scene.hit.begin(now, this.sweep.direction, 0);
        this.feedback.setText(this.sweep.style.hitMessage);
        if (!this.scene.health.hp) this.sweep.reset();
      } else {
        projectile.setVisible(false);
        if (!hazard && boss) this.scheduleBoss(now, "hurt");
        else if (!hazard) this.nextShot = now + 1100;
        this.scene.hit.begin(now, hazard ? 0 : this.vx, hazard ? 1 : this.vy);
        this.feedback.setText(unparryable ? "Dodge stripes!" : now < p.readyAt ? "Too early!" : "Missed!");
        if (hazard && !this.scene.health.hp) this.rain.reset();
      }
      if (result === "hit") dust.explode(10, x, y);
    } else if (result) {
      if (shape) {
        // Reuse the normal homing return. Damage still requires contact with the boss.
        ball.setTexture(boss.attacks.bounce.texture).setPosition(hazard.x, hazard.y).setVisible(true);
        shape.breakApart();
        this.wave = null;
      } else {
        this.vx *= -1;
        this.vy *= -1;
      }
      this.returning = true;
      this.score++;
      this.ink = Math.min(100, this.ink + (result === "perfect" ? 50 : 34));
      this.feedback.setText(result === "perfect" ? "Perfect!" : "Parried!");
    }

    this.drawRing(now, x, y);
    if (!this.drill && !boss) return;
    // A bouncing star can travel farther than its straight-line distance to the ring.
    const cueDistance = boss ? 114 : 126;
    const cue = !unparryable && ball.visible && !this.returning &&
      distance < cueDistance && now >= p.readyAt && p.started === null;
    if (cue) this.feedback.setText("E").setColor("#bd285a");
    else if (this.feedback.text === "E") this.feedback.setText("");
    if (!cue) this.feedback.setColor("#212839");
    if (!this.drill) return;
    counter.setText(this.score + " / " + PRACTICE_GOAL + " PARRIES    INK " + this.ink + "%");
    hint.setText(this.scene.drawing.message || (this.score >= PRACTICE_GOAL ? "Page complete!   Press R to try again."
      : this.striped && ball.visible ? "Drag a shield across the striped shot’s path or dodge!"
      : now < p.readyAt ? "Recovering…"
      : p.started !== null ? "Parry active"
      : this.ink >= 2 ? "Drag to draw. Level lines support you for 3 seconds."
      : "Tap E just before contact to earn ink."));
  }
}
