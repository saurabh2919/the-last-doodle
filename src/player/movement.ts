import type { GameScene } from "../shared/interfaces/scene.ts";
import Phaser from "phaser";
import { RUN_DISTANCE, RUN_FRAMES } from "../art.ts";

const pressed = Phaser.Input.Keyboard.JustDown;

// Hit reactions and drawing also use the scene's facing and landing timers.
export function movePlayer(scene: GameScene, now: number, dt: number, dir: number, ground: boolean, entering: boolean | undefined) {
  const { keys: k, body: b } = scene;
  if (ground) {
    scene.lastGround = now;
    if (!scene.grounded && scene.hit.landed !== now) {
      scene.landEnd = now + 95;
      scene.dust.explode(7, b.center.x, b.bottom);
    }
  }
  scene.grounded = ground;
  const stunned = scene.hit.stunned(now) || scene.hit.slam;
  if (pressed(k.SPACE) && !stunned) scene.jumpUntil = now + 110;
  if (!stunned && dir && now >= scene.dashEnd) scene.facing = dir;
  if (pressed(k.SHIFT) && !stunned && now >= scene.readyAt) {
    scene.dashEnd = now + 145;
    scene.readyAt = now + 720;
  }
  const dash = now < scene.dashEnd;
  b.setAllowGravity(!dash);
  if (dash) {
    b.setVelocity(810 * scene.facing, 0);
    scene.dust.explode(2, b.center.x - scene.facing * 20, b.center.y);
  } else if (!stunned) {
    b.setVelocityX(
      Phaser.Math.Linear(b.velocity.x, dir * 310, Math.min(1, dt / 55)),
    );
    if (scene.jumpUntil > now && now - scene.lastGround < 95) {
      b.setVelocityY(-680);
      scene.lastGround = -Infinity;
      scene.jumpUntil = 0;
      scene.landEnd = 0;
    }
    if (!k.SPACE.isDown && b.velocity.y < -370) b.setVelocityY(-370);
  }
  // Count actual horizontal travel, including acceleration and braking.
  const dx = b.center.x - scene.lastX;
  scene.lastX = b.center.x;
  const airborne = !ground || b.velocity.y < 0;
  // A backward slide after impact must not turn Scribble or trigger a run.
  const forwardTravel = dx * scene.facing;
  const running = !stunned && !dash && !airborne && forwardTravel > 0.1;
  let pose;
  if (dash) pose = "dash0";
  else if (airborne) pose = "air0";
  else if (running) {
    scene.runDistance = (scene.runDistance + forwardTravel) % RUN_DISTANCE;
    const frame = Math.round((scene.runDistance / RUN_DISTANCE) * RUN_FRAMES);
    pose = "run" + (frame % RUN_FRAMES);
  } else {
    pose = "idle" + (Math.floor(now / 155) % 8);
  }
  const stretch = dash
    ? 0.58
    : airborne
      ? 1.13
      : now < scene.landEnd
        ? 0.8
        : 1;
  scene.sprite
    .setPosition(b.center.x, b.bottom)
    .setTexture(pose)
    .setFlipX(scene.facing < 0)
    .setScale(1 / stretch, stretch);
  if (entering) return stunned;
  if (running && now - scene.lastDust > 85) {
    scene.dust.explode(2, b.center.x - scene.facing * 15, b.bottom);
    scene.lastDust = now;
  }
  return stunned;
}
