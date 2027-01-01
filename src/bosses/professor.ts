import type { Point } from "../shared/interfaces/geometry.ts";
import type { BossScene } from "../shared/interfaces/boss.ts";
import { createSketch } from "../sketch.ts";
import { HUD_HEIGHT, WIDTH as PAGE_WIDTH, HEIGHT as PAGE_HEIGHT } from "../shared/constants/arena.ts";
import { classroom, prepareClassroomAttacks } from "./classroom.ts";
import { BossHealth } from "./health.ts";
import { paint } from "../art.ts";

// The study's local origin sits near the monocle, below the hat.
const SCALE = 0.4;
const RECOIL_MS = 320;
const SCATTER_MS = 850;
const WIDTH = 192, HEIGHT = 124, ORIGIN_X = 110, ORIGIN_Y = 80;

export class Professor {
  scatterTime = 0;
  time = 0;
  recoil = 0;
  direction = 0;
  vertical = 0;
  defeatComplete = false;
  pixels!: Uint8ClampedArray;

  readonly scene;
  readonly attacks;
  readonly defeatTaunt;
  readonly victoryLine;
  readonly health;
  readonly fragments;
  readonly signal;
  readonly sprite;
  readonly eyes;
  readonly pupils;
  readonly entryMask;
  readonly parts;
  readonly bounds;

  constructor(scene: BossScene) {
    this.scene = scene;
    this.attacks = classroom;
    prepareClassroomAttacks(scene);
    this.defeatTaunt = "My doodles in math class lasted longer.";
    this.victoryLine = "Full marks, Scribble. Class dismissed!";
    this.health = new BossHealth(scene, "Professor Geometry", this.attacks.maxHP);
    for (const hurt of [false, true]) {
      paint(scene, hurt ? "professorHit" : "professor", WIDTH, HEIGHT, c => {
        c.translate(ORIGIN_X, ORIGIN_Y);
        c.scale(SCALE, SCALE);
        createSketch(c).professor(hurt ? 1 : 0);
        // Read once. Transparent space around the hat and ruler is not a hit.
        if (!hurt) this.pixels = c.getImageData(0, 0, WIDTH, HEIGHT).data;
      });
    }
    // Cache the ruler lift once, using the same cast pose as the motion study.
    for (let i = 1; i <= 4; i++) {
      paint(scene, "cast" + i, WIDTH, HEIGHT, c => {
        c.translate(ORIGIN_X, ORIGIN_Y);
        c.scale(SCALE, SCALE);
        createSketch(c).professor(0, i / 4);
      });
    }
    this.fragments = this.cutFragments();
    this.signal = scene.add.graphics();
    this.sprite = scene.add.image(0, 0, "professor")
      .setOrigin(ORIGIN_X / WIDTH, ORIGIN_Y / HEIGHT);
    this.eyes = [-1, 1].map(side =>
      scene.add.ellipse(0, 0, 32 * SCALE, 16 * SCALE, 0xfffef4)
        .setStrokeStyle(1.4, 0x212839)
        .setRotation(-side * 0.3575));
    this.pupils = this.eyes.map(() => scene.add.circle(0, 0, 2.8, 0x151a27));
    const clip = scene.make.graphics({}, false);
    clip.fillRect(0, HUD_HEIGHT, PAGE_WIDTH, PAGE_HEIGHT - HUD_HEIGHT);
    this.entryMask = clip.createGeometryMask();
    this.fragments.forEach(piece => piece.image.setMask(this.entryMask));
    this.parts = [this.sprite, ...this.eyes, ...this.pupils];
    this.bounds = this.sprite.getBounds();
  }

  reset() {
    this.sprite.setVisible(true);
    this.fragments.forEach(piece => piece.image.setVisible(false));
    this.scatterTime = 0;
    this.defeatComplete = false;
    this.signal.clear();
    this.time = 0;
    this.recoil = 0;
    this.direction = this.vertical = 0;
    this.health.reset();
    this.setHurt(false);
    this.update(0, this.scene.body.center);
  }

  // Cut the cached hurt pose into triangles meeting at the monocle.
  cutFragments() {
    const scene = this.scene;
    const source = scene.textures.get("professorHit").getSourceImage() as HTMLCanvasElement;
    const rim = [[0, 0], [72, 0], [135, 0], [WIDTH, 0], [WIDTH, 74],
      [WIDTH, HEIGHT], [121, HEIGHT], [46, HEIGHT], [0, HEIGHT], [0, 72]];
    return rim.map(([x, y], i) => {
      const [x2, y2] = rim[(i + 1) % rim.length];
      const key = "geometryPiece" + i;
      paint(scene, key, WIDTH, HEIGHT, c => {
        c.beginPath();
        c.moveTo(ORIGIN_X, ORIGIN_Y);
        c.lineTo(x, y);
        c.lineTo(x2, y2);
        c.clip();
        c.drawImage(source, 0, 0);
      });
      // Rotate each piece about its centroid as it flies out.
      const dx = (x + x2 - 2 * ORIGIN_X) / 3;
      const dy = (y + y2 - 2 * ORIGIN_Y) / 3;
      const image = scene.add.image(0, 0, key).setVisible(false)
        .setOrigin((ORIGIN_X + dx) / WIDTH, (ORIGIN_Y + dy) / HEIGHT);
      return { image, dx, dy, spin: (i % 2 ? 1 : -1) * (2 + i / 4) };
    });
  }

  scatter(dt: number) {
    const { x, y } = this.sprite;
    if (!this.scatterTime) {
      this.sprite.setVisible(false);
      this.scene.dust.explode(34, x, y);
    }
    this.scatterTime += dt;
    const t = Math.min(1, this.scatterTime / SCATTER_MS);
    this.defeatComplete = t === 1;
    for (const { image, dx, dy, spin } of this.fragments) {
      image.setVisible(!this.defeatComplete)
        .setPosition(x + dx * (1 + 3 * t), y + dy * (1 + 2 * t) - 92 * t + 360 * t * t)
        .setRotation(spin * t)
        .setAlpha(Math.min(1, (1 - t) * 2));
    }
  }

  enter(progress: number, target: Point) {
    // Slide in behind the HUD, settle, then look down at Scribble.
    this.health.hud.setAlpha(Math.min(1, progress * 2));
    if (progress === 0) this.parts.forEach(part => part.setMask(this.entryMask));
    if (progress === 1 && this.sprite.mask) this.parts.forEach(part => part.clearMask());
    const drop = Math.min(1, progress / 0.8) - 1;
    const y = 143 + 150 * drop * drop * (2.3 * drop + 1.3);
    this.sprite.setPosition(610, y);
    this.lookAt(610, y, target, Math.max(0, (progress - 0.72) / 0.28));
  }

  shotOrigin(side: number) {
    return { x: this.sprite.x + side * 68, y: this.sprite.y + 2 };
  }

  windUp(progress: number, side = 0, color = 0, dodgeOnly = false) {
    const frame = Math.min(4, Math.ceil(progress * 6));
    const key = frame ? "cast" + frame : "professor";
    if (this.sprite.texture.key !== key)
      this.sprite.setTexture(key).setOrigin(ORIGIN_X / WIDTH, ORIGIN_Y / HEIGHT);
    const g = this.signal.clear();
    if (!progress) return;
    const { x, y } = this.shotOrigin(side);
    g.lineStyle(3, color);
    if (dodgeOnly) {
      const size = 14 + progress * 7;
      g.lineStyle(5, color);
      g.lineBetween(x - size, y - size, x + size, y + size);
      g.lineBetween(x - size, y + size, x + size, y - size);
      return;
    }
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const length = 19 + 8 * progress;
      g.lineBetween(x + dx * 12, y + dy * 12, x + dx * length, y + dy * length);
    }
  }

  setHurt(hurt: boolean) {
    this.sprite.setTexture(hurt ? "professorHit" : "professor")
      .setOrigin(ORIGIN_X / WIDTH, ORIGIN_Y / HEIGHT);
    this.eyes.forEach(eye => eye.setVisible(!hurt));
    this.pupils.forEach(pupil => pupil.setVisible(!hurt));
  }

  // Nearest inked pixel inside the ball, in world coordinates.
  contact(ball: Point, radius: number) {
    const left = this.sprite.x - ORIGIN_X, top = this.sprite.y - ORIGIN_Y;
    const cx = ball.x - left, cy = ball.y - top;
    const minX = Math.max(0, Math.floor(cx - radius));
    const maxX = Math.min(WIDTH - 1, Math.ceil(cx + radius));
    const minY = Math.max(0, Math.floor(cy - radius));
    const maxY = Math.min(HEIGHT - 1, Math.ceil(cy + radius));
    let closest = radius * radius, point;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (this.pixels[4 * (y * WIDTH + x) + 3] < 128) continue;
        const d = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
        if (d <= closest) {
          closest = d;
          point = { x: left + x + 0.5, y: top + y + 0.5 };
        }
      }
    }
    return point;
  }

  takeHit(point: Point, vx: number, vy: number) {
    if (this.recoil > 0 || !this.health.damage()) return false;
    this.recoil = RECOIL_MS;
    this.direction = vx;
    this.vertical = vy;
    this.setHurt(true);
    this.scene.impactDust(22, point.x, point.y, Math.atan2(-vy, -vx));
    return true;
  }

  update(dt: number, target: Point) {
    if (!this.health.hp && !this.recoil) return this.scatter(dt);
    if (this.recoil > 0) {
      this.recoil = Math.max(0, this.recoil - dt);
      if (!this.recoil && this.health.hp) this.setHurt(false);
    }
    this.time += dt / 1000;
    const t = this.time;
    const x = 610 + 104 * Math.sin(t * 0.8);
    const y = 143 + 7 * Math.sin(t * 2.6);
    // Kick away from the strike, then settle back onto the hover path.
    const kick = (this.recoil / RECOIL_MS) ** 2;
    this.sprite.setPosition(x + 20 * kick * this.direction, y + 9 * kick * this.vertical)
      .setRotation(0.18 * kick * this.direction);
    this.sprite.getBounds(this.bounds);
    if (this.recoil || !this.health.hp) return;

    this.lookAt(x, y, target);
  }

  lookAt(x: number, y: number, target: Point, focus = 1) {
    const t = this.time;
    const gaze = Math.atan2(target.y - y, target.x - x);
    const blink = Math.min(1, Math.abs(t % 3.6 - 3.4) * 14);
    this.eyes.forEach((eye, i) => {
      const offset = (-17 + (i ? 22 : -22)) * SCALE;
      const cx = x + offset, cy = y - 14 * SCALE;
      eye.setPosition(cx, cy).setScale(1.18, 0.2 + 1.7 * blink);
      this.pupils[i].setPosition(cx + 3.5 * focus * Math.cos(gaze),
        cy + 2.3 * focus * blink * Math.sin(gaze)).setScale(1, blink);
    });
  }
}
