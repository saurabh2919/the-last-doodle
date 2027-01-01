import { WIDTH, HEIGHT, FLOOR, HUD_HEIGHT } from "./arena.js";
import { readSettings } from "./settings.js";
import Phaser from "phaser";
import { prepareArt, ledges, RUN_DISTANCE, RUN_FRAMES } from "./art.js";

import { setupPauseMenu } from "./pause-menu.js";
import { setupGameDialog } from "./game-dialog.js";
import { DuelIntro } from "./intro.js";
import { Professor } from "./bosses/professor.js";
import { Drawing } from "./drawing.js";
import { Health, SPAWN_X, SPAWN_Y } from "./health.js";
import { HitReaction } from "./hit.js";
import { Practice, PRACTICE_GOAL } from "./parry.js";

const params = new URLSearchParams(location.search);
const arena = params.get("arena") === "classroom";
const drill = !arena && params.get("drill") === "parry";
const course = !arena && !drill;
const layout = arena
  ? [[0, FLOOR, WIDTH]]
  : course
    ? ledges
    : ledges.slice(0, 1);
if (arena) document.body.classList.add("duel");
else document.title = "The Last Doodle · Training";
const UPWARD = 270;
const pressed = Phaser.Input.Keyboard.JustDown;
class GamePage extends Phaser.Scene {
  create() {
    this.pausedMs = 0;
    const settings = readSettings();
    this.fpsLabel = document.querySelector("#fps");
    this.fpsLabel.hidden = !settings.fps;
    document.querySelector("footer section").hidden = !settings.hints;
    prepareArt(this, { layout, arena, drill });
    document.querySelector("#course").hidden = course;
    document.querySelector("#mode").hidden = drill;
    document.querySelector("#arena").hidden = arena;
    if (arena) {
      this.result = setupGameDialog("#duel-result", (event) => {
        if (event.code === "KeyR" && !event.repeat) this.resetRun();
      });
      this.result.oncancel = (event) => event.preventDefault();
      this.result.querySelector("#retry").onclick = () => this.resetRun();
      this.physics.world.setBounds(0, HUD_HEIGHT, WIDTH, HEIGHT - HUD_HEIGHT);
      document.title = "The Last Doodle · Forgotten Classroom";
      document
        .querySelector("#game")
        .setAttribute(
          "aria-label",
          "Press Escape to pause. Parry pink stars with E. Dash clear of the blue X volley. Shields cannot stop it. Dodge striped triangles or draw a roof. Jump the ruler. Dodge or shield against needles. Parry the pink polygon corners. Land five returns to win.",
        );
    } else if (drill) {
      document
        .querySelector("#game")
        .setAttribute(
          "aria-label",
          `Tap E just before contact to reflect ${PRACTICE_GOAL} pink stars. Drag to draw shields against stripes. Horizontal lines are platforms.`,
        );
    }
    this.add.image(0, 0, "page").setOrigin(0).setDepth(-2);
    if (arena) this.boss = new Professor(this);
    const platforms = layout.map(([x, y, w]) => {
      const block = this.add.zone(x + w / 2, y + 6, w, 12);
      this.physics.add.existing(block, true);
      block.body.checkCollision.down = false;
      block.body.checkCollision.left = block.body.checkCollision.right = false;
      return block;
    });
    this.stars = layout
      .slice(1)
      .map(([x, y, w]) => this.add.image(x + w / 2, y - 49, "star"));
    this.counter = this.add
      .text(916, 32, "", { font: "bold 21px monospace", color: "#212839" })
      .setOrigin(1, 0);
    this.hint = this.add.text(95, 512, "", {
      font: "bold 16px monospace",
      color: "#212839",
    });
    if (arena) {
      this.counter.setPosition(146, 24).setOrigin(0, 0.5).setFontSize(18);
      this.hint.setPosition(262, 133).setOrigin(0.5).setFontSize(14);
    }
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
    if (import.meta.env.DEV && arena && params.get("preview") === "damage") {
      this.previewHit = this.input.keyboard.addKey("H");
    }
    this.practice = new Practice(this, drill);
    if (!course) {
      this.health = new Health(this);
      this.drawing = new Drawing(
        this,
        this.previewHit ? "Press R to refill ink." : undefined,
      );
      document.querySelector("#draw").hidden = false;
    }
    if (arena && !this.previewHit) this.intro = new DuelIntro(this);
    setupPauseMenu(this, drill);
    this.keys = this.input.keyboard.addKeys("A,D,LEFT,RIGHT,SPACE,SHIFT,R,E");
    document.querySelector("#reset").onclick = () => this.resetRun();
    this.resetRun();
    this.events.once(Phaser.Scenes.Events.RENDER, () => {
      document.body.classList.remove("loading");
    });
  }
  impactDust(count, x, y, angle) {
    // Phaser samples the angle at emission. Restore normal foot dust afterwards.
    this.dustDirection = Phaser.Math.RadToDeg(angle);
    this.dust.explode(count, x, y);
    this.dustDirection = UPWARD;
  }
  resetRun() {
    if (this.result?.open) this.result.close();
    if (this.intro) this.body.reset(WIDTH / 2, HEIGHT / 2);
    else
      this.body.reset(
        drill ? SPAWN_X : 120,
        arena ? FLOOR - this.body.halfHeight : SPAWN_Y,
      );
    this.hint.setText("");
    this.boss?.reset();
    this.drawing?.reset();
    this.health?.reset();
    this.hit.reset();
    this.practice.reset();
    if (this.previewHit) this.practice.ink = 100;
    this.body.setAllowGravity(!this.intro);
    this.facing = 1;
    this.lastX = this.body.center.x;
    this.runDistance = 0;
    this.dashEnd = this.readyAt = this.landEnd = this.jumpUntil = 0;
    this.lastGround = -Infinity;
    this.grounded = false;
    this.stars.forEach((star) => star.setVisible(true));
    this.dust.killAll();
    if (this.intro) {
      this.counter.setText("INK 0%");
      this.intro.reset();
    }
  }
  showResult(won) {
    const menu = this.result;
    menu.classList.toggle("won", won);
    menu
      .querySelector("#result")
      .setAttribute("aria-label", won ? "Victory!" : "Erased!");
    menu.querySelector("#result-message").textContent = won
      ? this.boss.victoryLine
      : this.boss.defeatTaunt;
    menu.querySelector("#retry").textContent = won
      ? "R · Play again"
      : "R · Retry";
    menu.showModal();
  }
  get playTime() {
    return this.time.now - this.pausedMs;
  }
  update(_time, dt) {
    const now = this.playTime;
    const k = this.keys,
      b = this.body;
    if (pressed(k.R)) this.resetRun();
    const ground = b.blocked.down || b.touching.down;
    this.intro?.update(now, ground);
    const entering = this.intro?.active;
    const won = this.boss?.health.hp === 0;
    if (this.result?.open) return;
    if (entering || won) {
      pressed(k.SPACE);
      pressed(k.SHIFT);
      pressed(k.E);
      if (this.intro?.drawing) return;
    }
    // Let the usual fall, landing squash and graphite dust play before GO.
    const dir =
      entering || won
        ? 0
        : Number(k.D.isDown || k.RIGHT.isDown) -
          Number(k.A.isDown || k.LEFT.isDown);
    this.hit.tick(now, ground);
    if (this.health?.hp === 0) {
      // Discard taps during the animation so they don't fire on respawn.
      pressed(k.SPACE);
      pressed(k.SHIFT);
      pressed(k.E);
      this.health.animate(now);
      if (this.result && this.health.readyForRetry(now)) this.showResult(false);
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
      const frame = Math.round((this.runDistance / RUN_DISTANCE) * RUN_FRAMES);
      pose = "run" + (frame % RUN_FRAMES);
    } else {
      pose = "idle" + (Math.floor(now / 155) % 8);
    }
    const stretch = dash
      ? 0.58
      : airborne
        ? 1.13
        : now < this.landEnd
          ? 0.8
          : 1;
    this.sprite
      .setPosition(b.center.x, b.bottom)
      .setTexture(pose)
      .setFlipX(this.facing < 0)
      .setScale(1 / stretch, stretch);
    if (entering) return;
    if (running && now - this.lastDust > 85) {
      this.dust.explode(2, b.center.x - this.facing * 15, b.bottom);
      this.lastDust = now;
    }
    if (
      this.previewHit &&
      pressed(this.previewHit) &&
      this.boss.health.hp &&
      !this.boss.recoil &&
      !this.practice.ball.visible
    ) {
      this.practice.ball.setPosition(b.center.x, b.center.y).setVisible(true);
      this.practice.flash = "parry";
      this.practice.returning = true;
    }
    this.boss?.update(dt, b.center);
    if (won) {
      if (this.boss.defeatComplete) this.showResult(true);
      return;
    }
    this.drawing?.update(now);
    this.practice.update(now, dt, pressed(k.E) && !stunned);
    this.hit.animate(now);
    if (course) this.updateStars(now, b);
    if (arena) {
      this.counter.setText(`INK ${this.practice.ink}%`);
      if (!this.boss.health.hp) {
        // Let Scribble land while the final hit plays out.
        this.dashEnd = this.jumpUntil = 0;
        this.drawing.reset();
        this.hint.setText("");
      } else {
        this.hint.setText(
          this.drawing.message ||
            (this.previewHit ? "H · Test hit     R · Reset" : ""),
        );
      }
    }
    if (!this.fpsLabel.hidden && now >= this.nextSample) {
      this.fpsLabel.textContent = Math.round(this.game.loop.actualFps) + " FPS";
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
  width: WIDTH,
  height: arena ? HEIGHT : 540,
  backgroundColor: "#fff9e7",
  scene: GamePage,
  physics: { default: "arcade", arcade: { gravity: { x: 0, y: 1450 } } },
  fps: { target: 60 },
});
if (import.meta.env.DEV) window.doodle = game;
