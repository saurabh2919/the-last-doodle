import type Phaser from "phaser";
// Each filled section represents one returned projectile.
export class BossHealth {
  hp = 0;

  readonly max;
  readonly hud;
  readonly segments;

  constructor(scene: Phaser.Scene, name: string, max: number) {
    this.max = max;
    this.hud = scene.add.container();
    this.hud.add(scene.add.text(542, 24, name, {
      fontFamily: "Georgia", fontSize: "18px", fontStyle: "italic bold", color: "#212839",
    }).setOrigin(0, 0.5));
    const width = 200 / max;
    this.segments = Array.from({ length: max }, (_, i) => {
      const x = 740 + (i + 0.5) * width;
      this.hud.add(scene.add.rectangle(x, 24, width - 4, 16, 0xfff9e7)
        .setStrokeStyle(2, 0x212839));
      return scene.add.rectangle(x, 24, width - 8, 12, 0xe9523e);
    });
    this.hud.add(this.segments);
  }

  reset() {
    this.hp = this.max;
    this.segments.forEach(segment => segment.setVisible(true));
  }

  damage() {
    if (!this.hp) return false;
    this.segments[--this.hp].setVisible(false);
    return true;
  }
}
