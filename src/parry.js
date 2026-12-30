export const PRACTICE_GOAL = 10;

// Times are milliseconds. Cooldown starts when the attempt resolves.
export const RADIUS = 55;
const ACTIVE = 200, PERFECT = 80, MISS_LOCK = 600, HIT_LOCK = 150;
const BALL = 18, BODY = 29;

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

  update(now, pressed, distance = Infinity, striped = false) {
    if (this.started !== null && now - this.started >= ACTIVE) {
      this.readyAt = this.started + ACTIVE + MISS_LOCK;
      this.started = null;
    }
    if (pressed && now >= this.readyAt && this.started === null)
      this.started = now;

    // Test the outer ring before the body, independent of facing.
    if (this.started !== null && distance <= RADIUS + BALL) {
      const perfect = now - this.started < PERFECT;
      this.started = null;
      if (striped) {
        this.readyAt = now + MISS_LOCK;
        return "broken";
      }
      this.readyAt = now + (perfect ? 0 : HIT_LOCK);
      return perfect ? "perfect" : "parry";
    }
    if (distance <= BODY + BALL) return "hit";
  }
}

export class Practice {
  constructor(scene, drill) {
    this.scene = scene;
    this.drill = drill;
    this.parry = new Parry();
    this.ring = scene.add.graphics();
    this.trail = scene.add.graphics();
    this.ball = scene.add.image(0, 0, "pinkStar");
    this.feedback = scene.add.text(480, 172, "", {
      font: "bold italic 36px Georgia", color: "#212839"
    }).setOrigin(0.5);
    this.reset();
  }

  reset() {
    this.parry.reset();
    this.score = this.ink = this.turn = 0;
    this.shots = 0;
    this.striped = false;
    this.nextShot = this.scene.time.now + 950;
    this.returning = false;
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

  impact(result, x, y, now) {
    // Project the incoming direction onto the ring, even on a late frame.
    const angle = Math.atan2(this.ball.y - y, this.ball.x - x);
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

    if (ball.visible) {
      const travel = (this.returning ? 780 : 310) * Math.min(dt, 50) / 1000;
      ball.x += this.vx * travel;
      ball.y += this.vy * travel;
      this.trail.lineStyle(4, this.returning ? impacts[this.flash].color : this.striped ? 0x212839 : 0xed5891, 0.7)
        .lineBetween(ball.x, ball.y, ball.x - 48*this.vx, ball.y - 48*this.vy);
      if (ball.x < -20 || ball.x > 980 || ball.y < -20 || ball.y > 560) {
        ball.setVisible(false);
        this.nextShot = now + 500;
        if (this.striped) this.feedback.setText("Dodged!");
      }
    }

    if (ball.visible && this.striped && this.scene.drawing?.blocks(ball, BALL)) {
      ball.setVisible(false);
      this.trail.clear();
      this.feedback.setText("Blocked!");
      this.nextShot = now + 1100;
    }

    const distance = ball.visible && !this.returning && !this.scene.hit.protected(now)
      ? Math.hypot(ball.x - x, ball.y - y) : Infinity;
    const result = p.update(now, pressed, distance, this.striped);
    if (impacts[result]) this.impact(result, x, y, now);
    if (result === "hit" || result === "broken") {
      ball.setVisible(false);
      this.nextShot = now + 1100;
      this.scene.hit.begin(now, this.vx, this.vy);
      this.feedback.setText(this.striped ? "Dodge stripes!" : now < p.readyAt ? "Too early!" : "Missed!");
      if (result === "hit") dust.explode(10, x, y);
    } else if (result) {
      this.returning = true;
      this.vx *= -1;
      this.vy *= -1;
      this.score++;
      this.ink = Math.min(100, this.ink + (result === "perfect" ? 50 : 34));
      this.feedback.setText(result === "perfect" ? "Perfect!" : "Parried!");
    }

    this.drawRing(now, x, y);
    if (!this.drill) return;
    counter.setText(this.score + " / " + PRACTICE_GOAL + " PARRIES    INK " + this.ink + "%");
    const cue = !this.striped && ball.visible && !this.returning && distance < 126 && now >= p.readyAt && p.started === null;
    if (cue) this.feedback.setText("E").setColor("#bd285a");
    else if (this.feedback.text === "E") this.feedback.setText("");
    if (!cue) this.feedback.setColor("#212839");
    hint.setText(this.scene.drawing.message || (this.score >= PRACTICE_GOAL ? "Page complete!   Press R to try again."
      : this.striped && ball.visible ? "Drag a shield across the striped shot’s path or dodge!"
      : now < p.readyAt ? "Recovering…"
      : p.started !== null ? "Parry active"
      : this.ink >= 2 ? "Drag to draw. Level lines support you for 3 seconds."
      : "Tap E just before contact to earn ink."));
  }
}
