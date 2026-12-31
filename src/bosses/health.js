// Each filled section represents one returned projectile.
export class BossHealth {
  constructor(scene, name, max) {
    this.max = max;
    scene.add.text(542, 24, name, {
      fontFamily: "Georgia", fontSize: "18px", fontStyle: "italic bold", color: "#212839",
    }).setOrigin(0, 0.5);
    const width = 200 / max;
    this.segments = Array.from({ length: max }, (_, i) => {
      const x = 740 + (i + 0.5) * width;
      scene.add.rectangle(x, 24, width - 4, 16, 0xfff9e7)
        .setStrokeStyle(2, 0x212839);
      return scene.add.rectangle(x, 24, width - 8, 12, 0xe9523e);
    });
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
