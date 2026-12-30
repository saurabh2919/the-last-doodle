import Phaser from "phaser";
import { prepareArt, ledges, RUN_DISTANCE, RUN_FRAMES } from "./art.js";

import { Drawing } from "./drawing.js";
import { Health, SPAWN_X, SPAWN_Y } from "./health.js";
import { HitReaction } from "./hit.js";
import { Practice, PRACTICE_GOAL } from "./parry.js";

const drill = new URLSearchParams(location.search).get("drill") === "parry";
const UPWARD = 270;
const pressed = Phaser.Input.Keyboard.JustDown;
class Training extends Phaser.Scene {
  create() {
    prepareArt(this, drill);
    if (drill) {
      document.querySelector("#mode").href = "./play.html";
      document.querySelector("#mode").textContent = "Star course";
      document.querySelector("#game").setAttribute("aria-label", `Tap E just before contact to reflect ${PRACTICE_GOAL} pink stars. Drag to draw shields against stripes. Horizontal lines are platforms.`);
    }
    this.add.image(0, 0, "page").setOrigin(0).setDepth(-2);
    const platforms = (drill ? ledges.slice(0, 1) : ledges).map(([x, y, w]) => {
      const block = this.add.zone(x + w / 2, y + 6, w, 12);
      this.physics.add.existing(block, true);
      block.body.checkCollision.down = false;
      block.body.checkCollision.left = block.body.checkCollision.right = false;
      return block;
    });
    this.stars = drill ? [] : ledges
      .slice(1)
      .map(([x, y, w]) => this.add.image(x + w / 2, y - 49, "star"));
    this.counter = this.add
      .text(916, 32, "", { font: "bold 21px monospace", color: "#212839" })
      .setOrigin(1, 0);
    this.hint = this.add.text(95, 512, "", {
      font: "bold 16px monospace",
      color: "#212839",
    });
    this.dustDirection = UPWARD;
    this.dust = this.add.particles(0, 0, "dust", {
      emitting: false,
      speed: { min: 40, max: 165 },
      angle: () => this.dustDirection + Phaser.Math.FloatBetween(-75, 75),
      lifespan: 310,
      gravityY: 430,
      alpha: { start: 0.75, end: 0 },
      rotate: { min: -45, max: 45 },
    });
    this.player = this.add.zone(120, 432, 52, 70);
    this.physics.add.existing(this.player);
    this.body = this.player.body;
    this.body.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, platforms);
    this.sprite = this.add.image(0, 0, "idle0").setOrigin(0.5, 81 / 84);
    this.hit = new HitReaction(this);
    this.practice = new Practice(this, drill);
    if (drill) {
      this.health = new Health(this);
      this.drawing = new Drawing(this);
      document.querySelector("#draw").hidden = false;
    }
    this.keys = this.input.keyboard.addKeys("A,D,LEFT,RIGHT,SPACE,SHIFT,R,E");
    document.querySelector("#reset").onclick = () => this.resetRun();
    this.resetRun();
  }
  impactDust(count, x, y, angle) {
    // Phaser samples the angle at emission. Restore normal foot dust afterwards.
    this.dustDirection = Phaser.Math.RadToDeg(angle);
    this.dust.explode(count, x, y);
    this.dustDirection = UPWARD;
  }
  resetRun() {
    this.body.reset(drill ? SPAWN_X : 120, SPAWN_Y);
    this.drawing?.reset();
    this.health?.reset();
    this.hit.reset();
    this.practice.reset();
    this.body.setAllowGravity(true);
    this.facing = 1;
    this.lastX = this.body.center.x;
    this.runDistance = 0;
    this.dashEnd = this.readyAt = this.landEnd = this.jumpUntil = 0;
    this.lastGround = -Infinity;
    this.grounded = false;
    this.stars.forEach((star) => star.setVisible(true));
    this.dust.killAll();
  }
  update(now, dt) {
    const k = this.keys,
      b = this.body;
    if (pressed(k.R)) this.resetRun();
    const dir =
      Number(k.D.isDown || k.RIGHT.isDown) -
      Number(k.A.isDown || k.LEFT.isDown);
    const ground = b.blocked.down || b.touching.down;
    this.hit.tick(now, ground);
    if (this.health?.hp === 0) {
      // Discard taps during the animation so they don't fire on respawn.
      pressed(k.SPACE);
      pressed(k.SHIFT);
      pressed(k.E);
      this.health.animate(now);
      return;
    }
    if (ground) {
      this.lastGround = now;
      if (!this.grounded && this.hit.landed !== now) {
        this.landEnd = now + 95;
        this.dust.explode(7, b.center.x, b.bottom);
      }
    }
    this.grounded = ground;
    const stunned = this.hit.stunned(now) || this.hit.slam;
    if (pressed(k.SPACE) && !stunned) this.jumpUntil = now + 110;
    if (!stunned && dir && now >= this.dashEnd) this.facing = dir;
    if (pressed(k.SHIFT) && !stunned && now >= this.readyAt) {
      this.dashEnd = now + 145;
      this.readyAt = now + 720;
    }
    const dash = now < this.dashEnd;
    b.setAllowGravity(!dash);
    if (dash) {
      b.setVelocity(810 * this.facing, 0);
      this.dust.explode(2, b.center.x - this.facing * 20, b.center.y);
    } else if (!stunned) {
      b.setVelocityX(
        Phaser.Math.Linear(b.velocity.x, dir * 310, Math.min(1, dt / 55)),
      );
      if (this.jumpUntil > now && now - this.lastGround < 95) {
        b.setVelocityY(-680);
        this.lastGround = -Infinity;
        this.jumpUntil = 0;
        this.landEnd = 0;
      }
      if (!k.SPACE.isDown && b.velocity.y < -370) b.setVelocityY(-370);
    }
    // Count actual horizontal travel, including acceleration and braking.
    const dx = b.center.x - this.lastX;
    this.lastX = b.center.x;
    const airborne = !ground || b.velocity.y < 0;
    // A backward slide after impact must not turn Scribble or trigger a run.
    const forwardTravel = dx * this.facing;
    const running = !stunned && !dash && !airborne && forwardTravel > 0.1;
    let pose;
    if (dash) pose = "dash0";
    else if (airborne) pose = "air0";
    else if (running) {
      this.runDistance = (this.runDistance + forwardTravel) % RUN_DISTANCE;
      const frame = Math.round(this.runDistance / RUN_DISTANCE * RUN_FRAMES);
      pose = "run" + (frame % RUN_FRAMES);
    } else {
      pose = "idle" + (Math.floor(now / 155) % 8);
    }
    const stretch = dash ? 0.58 : airborne ? 1.13 : now < this.landEnd ? 0.8 : 1;
    this.sprite
      .setPosition(b.center.x, b.bottom)
      .setTexture(pose)
      .setFlipX(this.facing < 0)
      .setScale(1 / stretch, stretch);
    if (running && now - this.lastDust > 85) {
      this.dust.explode(2, b.center.x - this.facing * 15, b.bottom);
      this.lastDust = now;
    }
    this.drawing?.update(now);
    this.practice.update(now, dt, pressed(k.E) && !stunned);
    this.hit.animate(now);
    if (!drill) this.updateStars(now, b);
    if (now >= this.nextSample) {
      document.querySelector("#fps").textContent =
        Math.round(this.game.loop.actualFps) + " FPS";
      this.nextSample = now + 500;
    }
  }
  updateStars(now, b) {
    this.stars.forEach((star, i) => {
      star.y = ledges[i + 1][1] - 49 + 5 * Math.sin(now * 0.004 + i);
      if (
        star.visible &&
        Math.abs(star.x - b.center.x) < 42 &&
        Math.abs(star.y - b.center.y) < 51
      ) {
        star.setVisible(false);
        this.dust.explode(16, star.x, star.y);
      }
    });
    const count = this.stars.filter((s) => !s.visible).length;
    this.counter.setText(count + " / 3 STARS");
    this.hint.setText(
      count === 3
        ? "Page complete!   Press R to run again."
        : now < this.readyAt
          ? "Dash recharging…"
          : "Dash ready   /   Hold Space for a higher jump.",
    );
  }
  nextSample = 0;
  lastDust = 0;
}
const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: "game",
  width: 960,
  height: 540,
  backgroundColor: "#fff9e7",
  scene: Training,
  physics: { default: "arcade", arcade: { gravity: { x: 0, y: 1450 } } },
  fps: { target: 60 },
});
if (import.meta.env.DEV) window.doodle = game;
