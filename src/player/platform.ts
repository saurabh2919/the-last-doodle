import type { GameScene } from "../shared/interfaces/scene.ts";
import type Phaser from "phaser";

// The body is attached synchronously by Arcade. Only the top face supports Scribble.
export function createPlatform(scene: Phaser.Scene, x: number, y: number, width: number) {
  const zone = scene.add.zone(x + width / 2, y + 6, Math.abs(width), 12);
  scene.physics.add.existing(zone, true);
  const sides = (zone.body as Phaser.Physics.Arcade.StaticBody).checkCollision;
  sides.left = sides.right = sides.down = false;
  return zone;
}

export function onDrawnPlatform(scene: GameScene) {
  const { body, grounded } = scene;
  return grounded && !!scene.drawing?.lines.some(
    line => line.zone && Math.abs(body.bottom - line.y) < 1 &&
      body.right > Math.min(line.x, line.x + line.dx) && body.left < Math.max(line.x, line.x + line.dx),
  );
}
