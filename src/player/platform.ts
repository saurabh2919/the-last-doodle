import type Phaser from "phaser";

// The body is attached synchronously by Arcade. Only the top face supports Scribble.
export function createPlatform(scene: Phaser.Scene, x: number, y: number, width: number) {
  const zone = scene.add.zone(x + width / 2, y + 6, Math.abs(width), 12);
  scene.physics.add.existing(zone, true);
  const sides = (zone.body as Phaser.Physics.Arcade.StaticBody).checkCollision;
  sides.left = sides.right = sides.down = false;
  return zone;
}
