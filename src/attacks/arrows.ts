import type Phaser from "phaser";
import { FLOOR } from "../shared/constants/arena.ts";

// Draw once per warning. The attack animates the whole group with setAlpha.
export function drawEdgeArrows(g: Phaser.GameObjects.Graphics, direction: number, color: number, outline: number) {
  const y = FLOOR - 25;
  const edge = direction > 0 ? 0 : 960;
  for (let i = 0; i < 3; i++) {
    const center = edge + direction * (32 + i * 36);
    const tip = center + direction * 12;
    const tail = center - direction * 10;
    g.lineStyle(9, outline).lineBetween(tail, y - 14, tip, y).lineBetween(tip, y, tail, y + 14);
    g.lineStyle(5, color).lineBetween(tail, y - 14, tip, y).lineBetween(tip, y, tail, y + 14);
  }
}
