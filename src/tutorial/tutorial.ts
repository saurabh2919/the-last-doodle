import { onDrawnPlatform } from "../player/platform.ts";
import type { GameScene } from "../shared/interfaces/scene.ts";
import type { Drawing } from "../drawing.ts";
import type { TrainingOutcome } from "../combat/combat.ts";
import { FLOOR, WIDTH } from "../shared/constants/arena.ts";

const lessons = [
  ["move", "Find your feet.", "Use A and D or the arrow keys to reach the star."],
  ["jump", "Reach a little higher.", "Move beneath the star and hold Space to jump."],
  ["dash", "Dash through the star.", "Run toward it and tap Shift just before you reach it."],
  ["parry", "Send pink stars back.", "Tap E just before contact. A parry earns ink."],
  ["dodge", "Stripes break your parry.", "Hold Space to jump over the striped shot."],
  ["shield", "Draw a shield.", "Drag down the dotted line and release to block the shot."],
  ["platform", "Make a temporary platform.", "Drag across the dots, release, then hold Space to land on it."],
] as const;

type Lesson = typeof lessons[number][0];

const targets = {
  move: { x: 290, y: FLOOR - 35 },
  jump: { x: 430, y: FLOOR - 178 },
  dash: { x: 630, y: FLOOR - 35 },
};

export function lessonPassed(lesson: Lesson, scene: GameScene, now: number, outcome?: TrainingOutcome) {
  const { body, grounded } = scene;
  const { x, y } = body.center;
  switch (lesson) {
    case "move":
    case "jump":
    case "dash": {
      const target = targets[lesson];
      if (Math.abs(x - target.x) >= 42 || Math.abs(y - target.y) >= 51) return false;
      if (lesson === "move") return grounded;
      return lesson === "jump" || now < scene.dashEnd;
    }
    case "parry": return outcome === "parried";
    case "dodge": return outcome === "dodged";
    case "shield": return outcome === "blocked";
    case "platform": return body.bottom < FLOOR && onDrawnPlatform(scene);
  }
}

export class Tutorial {
  readonly scene;
  readonly drawing;
  readonly finish;
  readonly star;
  readonly heading;
  readonly progress;
  readonly guide;
  index = 0;
  nextShot = 0;
  finishAt = 0;

  constructor(scene: GameScene, drawing: Drawing, finish: () => void) {
    this.scene = scene;
    this.drawing = drawing;
    this.finish = finish;
    this.star = scene.add.image(0, 0, "star");
    this.heading = scene.add.text(94, 77, "", { fontFamily: "Georgia", fontSize: "25px", fontStyle: "bold italic", color: "#212839" });
    this.progress = scene.add.text(67, 24, "", { font: "bold 15px monospace", color: "#b83c30" }).setOrigin(0.5);
    this.guide = scene.add.graphics().setDepth(-1.5);
    scene.counter.setX(726);
  }

  reset() {
    this.finishAt = 0;
    this.start(0, this.scene.playTime);
  }

  private start(index: number, now: number) {
    const { combat, body, hint } = this.scene;
    this.index = index;
    this.guide.clear();
    this.star.setVisible(false);
    this.drawing.enabled = false;
    combat.feedback.setText("");
    if (index === lessons.length) {
      this.drawing.cancel();
      this.heading.setText("Well drawn!");
      hint.setText("You’ve mastered all seven steps.");
      this.finishAt = now + 800;
      return;
    }
    this.drawing.reset();
    const [lesson, heading, prompt] = lessons[index];
    this.progress.setText(`STEP ${index + 1}/${lessons.length}`);
    this.heading.setText(heading);
    hint.setText(prompt);
    this.nextShot = now + 1050;
    if (lesson === "move" || lesson === "jump" || lesson === "dash")
      this.star.setPosition(targets[lesson].x, targets[lesson].y).setVisible(true);
    if (lesson === "shield" || lesson === "platform") {
      this.drawing.enabled = true;
      this.markStroke(body.center.x, lesson === "shield");
      if (lesson === "platform") combat.ink = 50;
    }
  }

  private markStroke(x: number, vertical: boolean) {
    this.positionGuide(x, vertical);
    const dots = vertical ? 10 : 16;
    this.guide.fillStyle(0x14715f, 0.7);
    for (let i = 0; i <= dots; i++)
      this.guide.fillCircle(vertical ? 0 : i * 10, vertical ? i * 10 : 0, i === 0 || i === dots ? 5 : 2);
  }

  private positionGuide(x: number, vertical: boolean) {
    const left = vertical ? x + (x < WIDTH / 2 ? 150 : -150) : Math.max(20, Math.min(WIDTH - 180, x - 80));
    this.guide.setPosition(left, FLOOR - 108);
  }

  update(now: number, outcome?: TrainingOutcome) {
    if (this.finishAt) {
      if (now >= this.finishAt) {
        this.finishAt = Infinity;
        this.finish();
      }
      return;
    }
    const { body, combat, counter, hint, dust } = this.scene;
    const [lesson, , prompt] = lessons[this.index];
    counter.setText(this.index >= 3 ? `INK ${combat.ink}%` : "");
    if (lessonPassed(lesson, this.scene, now, outcome)) {
      if (this.star.visible) dust.explode(16, this.star.x, this.star.y);
      this.start(this.index + 1, now);
      return;
    }
    if (this.drawing.enabled) {
      const hasLine = this.drawing.lines.length > 0;
      this.guide.setVisible(!hasLine);
      if (!hasLine && !this.drawing.start) {
        this.positionGuide(body.center.x, lesson === "shield");
        if (combat.ink < (lesson === "platform" ? 50 : 34)) combat.ink = 50;
      }
      hint.setText(this.drawing.message || (lesson === "platform" && hasLine
        ? this.drawing.lines.some(line => line.zone)
          ? "Jump onto your line before it fades in three seconds."
          : "Keep the line level. Try again when it fades."
        : prompt));
    }
    if (lesson !== "parry" && lesson !== "dodge" && lesson !== "shield") return;
    if (outcome) this.nextShot = now + 1100;
    if (now < this.nextShot || combat.ball.visible || !this.scene.grounded) return;
    // Wait for the first released stroke so trackpad users can take their time.
    if (lesson === "shield" && !this.drawing.lines.length) return;
    const { x, y } = body.center;
    combat.fireTrainingShot(x < WIDTH / 2 ? WIDTH - 42 : 42, y, x, y, lesson !== "parry");
    this.nextShot = now + 1800;
  }
}
