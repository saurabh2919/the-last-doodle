import type { Controls, GameScene } from "./shared/interfaces/scene.ts";
import type { Boss } from "./shared/interfaces/boss.ts";
import { createPlatform } from "./player/platform.ts";
import { ParryResult } from "./shared/enums/parry-result.ts";
import { WIDTH, HEIGHT, FLOOR, HUD_HEIGHT } from "./shared/constants/arena.ts";
import { levels, selectLevel } from "./levels.ts";
import Phaser from "phaser";
import { movePlayer } from "./player/movement.ts";
import { prepareArt } from "./art.ts";

import { setupPauseMenu } from "./pause-menu.ts";
import { setupPlayPage, setupResult, showResult } from "./ui/play-page.ts";
import { DuelIntro } from "./intro.ts";
import { bosses } from "./bosses/registry.ts";
import { Drawing } from "./drawing.ts";
import { Health, SPAWN_X, SPAWN_Y } from "./health.ts";
import { HitReaction } from "./hit.ts";
import { Combat } from "./combat/combat.ts";

const params = new URLSearchParams(location.search);
const level = selectLevel(params);
const arena = !!level.boss;
const drill = level === levels.parry;
const course = level === levels.course;
const { layout } = level;
const UPWARD = 270;
const pressed = Phaser.Input.Keyboard.JustDown;
class GamePage extends Phaser.Scene implements GameScene {
  // Phaser creates the scene before calling create() to attach the game objects.
  player!: Phaser.GameObjects.Zone;
  body!: Phaser.Physics.Arcade.Body;
  sprite!: Phaser.GameObjects.Image;
  stars!: Phaser.GameObjects.Image[];
  dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  counter!: Phaser.GameObjects.Text;
  hint!: Phaser.GameObjects.Text;
  fpsLabel!: HTMLElement;
  keys!: Controls;
  combat!: Combat;
  hit!: HitReaction;
  health?: Health;
  boss?: Boss;
  intro?: DuelIntro;
  drawing?: Drawing;
  result?: HTMLDialogElement;
  previewHit?: Phaser.Input.Keyboard.Key;

  pausedMs = 0;
  dustDirection = UPWARD;
  facing = 1;
  lastX = 0;
  runDistance = 0;
  dashEnd = 0;
  readyAt = 0;
  landEnd = 0;
  jumpUntil = 0;
  lastGround = -Infinity;
  grounded = false;

  create() {
    this.pausedMs = 0;
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Gameplay requires Phaser keyboard input");
    const restart = () => this.resetRun();
    this.fpsLabel = setupPlayPage(level, restart);
    prepareArt(this, { layout, height: level.height, arena, drill });
    if (arena) {
      this.result = setupResult(restart);
      this.physics.world.setBounds(0, HUD_HEIGHT, WIDTH, level.height - HUD_HEIGHT);
    }
    this.add.image(0, 0, "page").setOrigin(0).setDepth(-2);
    if (level.boss) this.boss = new bosses[level.boss](this);
    const platforms = layout.map(([x, y, w]) => createPlatform(this, x, y, w));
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
    this.body = this.player.body as Phaser.Physics.Arcade.Body;
    this.body.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, platforms);
    this.sprite = this.add.image(0, 0, "idle0").setOrigin(0.5, 81 / 84);
    this.hit = new HitReaction(this);
    if (import.meta.env.DEV && arena && params.get("preview") === "damage") {
      this.previewHit = keyboard.addKey("H");
    }
    this.combat = new Combat(this, drill);
    if (!course) {
      this.health = new Health(this);
      this.drawing = new Drawing(
        this,
        this.previewHit ? "Press R to refill ink." : undefined,
      );
    }
    if (arena && !this.previewHit) this.intro = new DuelIntro(this);
    setupPauseMenu(this, level);
    this.keys = keyboard.addKeys("A,D,LEFT,RIGHT,SPACE,SHIFT,R,E") as Controls;
    this.resetRun();
    this.events.once(Phaser.Scenes.Events.RENDER, () => {
      document.body.classList.remove("loading");
    });
  }
  impactDust(count: number, x: number, y: number, angle: number) {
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
    this.combat.reset();
    if (this.previewHit) this.combat.ink = 100;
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
  get playTime() {
    return this.time.now - this.pausedMs;
  }
  update(_time: number, dt: number) {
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
      if (this.result && this.boss && this.health.readyForRetry(now)) showResult(this.result, this.boss, false);
      return;
    }
    const stunned = movePlayer(this, now, dt, dir, ground, entering);
    if (entering) return;
    if (
      this.previewHit &&
      pressed(this.previewHit) &&
      this.boss?.health.hp &&
      !this.boss.recoil &&
      !this.combat.ball.visible
    ) {
      this.combat.ball.setPosition(b.center.x, b.center.y).setVisible(true);
      this.combat.flash = ParryResult.Parry;
      this.combat.returning = true;
    }
    this.boss?.update(dt, b.center);
    if (won) {
      if (this.result && this.boss?.defeatComplete) showResult(this.result, this.boss, true);
      return;
    }
    this.drawing?.update(now);
    this.combat.update(now, dt, pressed(k.E) && !stunned);
    this.hit.animate(now);
    if (course) this.updateStars(now, b);
    if (this.boss && this.drawing) {
      this.counter.setText(`INK ${this.combat.ink}%`);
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
  updateStars(now: number, b: Phaser.Physics.Arcade.Body) {
    this.stars.forEach((star, i) => {
      star.y = layout[i + 1][1] - 49 + 5 * Math.sin(now * 0.004 + i);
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
  height: level.height,
  backgroundColor: "#fff9e7",
  scene: GamePage,
  physics: { default: "arcade", arcade: { gravity: { x: 0, y: 1450 } } },
  fps: { target: 60 },
});
if (import.meta.env.DEV) window.doodle = game;
