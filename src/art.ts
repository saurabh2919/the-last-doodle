import type Phaser from "phaser";
import type { Platform } from "./shared/interfaces/level.ts";
import { WIDTH } from "./shared/constants/arena.ts";
import { agedPaper, wornEdges } from "./paper.ts";
import { PRACTICE_GOAL } from "./shared/constants/parry.ts";

interface PageOptions { layout: Platform[]; arena: boolean; drill: boolean; height: number }

const ink = "#212839",
  paper = "#fff9e7";
export function paint(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const texture = scene.textures.createCanvas(key, w, h);
  if (!texture) throw new Error("Cannot create texture " + key);
  const c = texture.context;
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = c.fillStyle = ink;
  draw(c);
  texture.refresh();
}
function line(c: CanvasRenderingContext2D, d: string, width = 2, color = ink) {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke(new Path2D(d));
}
function page(c: CanvasRenderingContext2D, { layout, arena, drill }: PageOptions) {
  if (arena) {
    agedPaper(c);
    classroom(c, layout[0]);
    wornEdges(c);
    return;
  }
  c.fillStyle = paper;
  c.fillRect(0, 0, 960, 540);
  for (let y = 25; y < 540; y += 28) line(c, "M0 " + y + "h960", 1, "#bdd6dc");
  line(c, "M62 0v540 M68 0v540", 1, "#e9988b");
  for (let y = 85; y < 540; y += 120) {
    c.fillStyle = "#d8ccb4";
    c.beginPath();
    c.arc(29, y, 9, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = ink;
  c.font = "bold italic 28px Georgia";
  c.fillText(drill ? "Parry practice" : "Training page", 94, 52);
  c.font = "italic 18px Georgia";
  c.fillText(drill ? `Reflect ${PRACTICE_GOAL} stars. Block or dodge stripes.` : "Collect all three stars.", 95, 82);
  line(c, "M93 60 Q172 55 264 61", 2, "#ce4935");
  c.save();
  c.globalAlpha = 0.26;
  line(
    c,
    "M308 260 Q377 142 442 202 M422 198 L446 205 441 184 M507 110 l14 -47 13 20 50 -37 -26 59 -27 -17 M507 110 l24 -22 M584 46 l-50 37 M142 214 l7 19 18 7 -18 6 -7 19 -6 -19 -18 -6 18 -7Z",
  );
  line(c, "M646 410 l58 -95 57 95Z M675 410 v-15 h-18 M695 331 l12 10 8 -5");
  c.font = "italic bold 25px Georgia";
  c.fillText("a² + b² = c²", 736, 360);
  c.restore();
  for (const [x, y, w] of layout) {
    c.fillStyle = "#96cfc0";
    c.fillRect(x, y, w, 12);
    line(c, "M" + x + " " + y + "h" + w + "v12h-" + w + "Z", 3);
    for (let i = 7; i < w; i += 9)
      line(c, "M" + (x + i) + " " + (y + 2) + "l-6 8", 1, "#426368");
  }
}

// Cache these construction marks and the ruler with the rest of the notebook.
function classroom(c: CanvasRenderingContext2D, [x, y, w]: Platform) {
  c.save();
  c.globalAlpha = 0.17;
  // Folded paper plane and a faint flight path in the upper margin.
  line(c, "M771 117l111 -45 -38 70 -29 -20 -13 17 -2 -21Z M800 118l82 -46 -67 50 -13 17", 2);
  c.setLineDash([6, 7]);
  line(c, "M781 132C713 175 739 204 755 190S743 142 684 203", 1.5);
  c.setLineDash([]);
  // A stack of exercise books at the foot of the page.
  c.save();
  c.translate(85, 504);
  c.rotate(-0.06);
  for (const [left, top, width] of [[0, 0, 165], [15, -25, 132], [-4, -50, 148]]) {
    c.save();
    c.translate(left, top);
    c.scale(width / 160, 1);
    line(c, "M160 0H10Q-4 10 10 22H160Q148 10 160 0Z M10 0l26 -14h137l-13 14 M154 6H38 M153 14H86", 1.5);
    c.restore();
  }
  c.restore();
  c.translate(0, 30);
  c.font = "italic bold 21px Georgia";
  c.fillText("A", 108, 166);
  c.fillText("B", 104, 300);
  c.fillText("C", 285, 299);
  line(c, "M126 162 L125 280 284 281 Z M126 263h16v17 M244 281q0 -13 9 -23");
  line(c, "M123 164L282 283 M130 158v96 M146 284l132 -1", 1);
  c.fillText("a² + b² = c²", 149, 321);
  c.translate(796, 330);
  c.rotate(-0.13);
  c.beginPath();
  c.arc(0, 0, 79, 0, Math.PI * 2);
  c.stroke();
  line(c, "M-91 0H91 M0 -91V91 M-79 0L-40 -68H40L79 0 40 68H-40Z M0 0L40 -68 M25 0Q25 -15 12 -22");
  c.fillText("60°", 30, -12);
  c.setLineDash([5, 6]);
  line(c, "M-40 -68L40 68 M-40 68L40 -68", 1);
  c.restore();

  c.fillStyle = "#f8ce71";
  c.fillRect(x, y, w, 28);
  line(c, `M${x} ${y}h${w}v28h-${w}Z`, 3);
  c.fillStyle = ink;
  c.font = "bold 11px monospace";
  for (let i = 0; i < w; i += 8) {
    const major = i % 80 === 0;
    line(c, `M${x+i} ${y}v${major ? 16 : i % 40 ? 6 : 10}`, 1.4);
    if (major) c.fillText(String(i / 80), x+i+4, y+20);
  }
}

// One full cycle takes two steps. Each planted foot travels half this distance.
export const RUN_DISTANCE = 96;
export const RUN_FRAMES = 24;
const LEAN = 0.19;

export const REDRAW_FRAMES = 16;

export function scribble(c: CanvasRenderingContext2D, i: number, pose: string, looseEnd = true) {
  const amount = pose === "redraw" ? (i + 1) / REDRAW_FRAMES : 1;
  c.translate(56, 79);
  const running = pose === "run";
  const phase = (i * 2 * Math.PI) / (running ? RUN_FRAMES : 8);
  const lean = running ? LEAN : 0;
  for (const side of [-1, 1]) {
    if (amount < 0.7) continue;
    if (!running) {
      const footY = pose === "dash" ? -19 : pose === "air" ? -10 : 0;
      line(c, `M${side * 7} -22 L${side * 10} ${footY}h5`, 4);
      continue;
    }

    // Opposite legs alternate. The planted foot sweeps back at ground speed.
    const step = (i / RUN_FRAMES + (side < 0 ? 0.5 : 0)) % 1;
    const swing = step < 0.5 ? 0 : Math.sin((step - 0.5) * 2 * Math.PI);
    const stride = (Math.abs(step - 0.5) - 0.25) * RUN_DISTANCE;
    const hipX = side * 4 + Math.sin(lean) * 22;
    const footX = stride - 4;
    const kneeX = (hipX + footX) / 2 + 3 + swing * 9;
    line(c, `M${hipX} -22 Q${kneeX} -10 ${footX} ${-10 * swing}h5`, 4);
  }
  // Lean forward from the ground, keeping the soles flat.
  const bob = running ? 2 * Math.cos(2 * phase) : Math.sin(phase) * 2;
  c.translate(Math.sin(lean) * 38, -38 + bob);
  c.rotate(lean);
  if (looseEnd && amount < 1) {
    // The loose end winds back into the knot as the drawing fills in.
    const tip = 43 - 80 * amount;
    line(c, `M${tip} 23 Q-46 29 -26 -6 T24 0`, 1.6);
  } else if (amount === 1) {
    if (looseEnd) line(
      c,
      "M-19 -4 C-56 -32 -33 26 -17 2 Q-48 -9 -51 -28 M-29 1 Q-46 6 -53 -11",
      1.6,
    );
    c.beginPath();
    c.arc(0, 0, 25, 0, 7);
    c.fill();
  }
  for (let j = 0; j < Math.ceil(40 * amount * amount); j++) {
    c.beginPath();
    c.ellipse(
      2 * Math.sin(j * 3),
      2 * Math.sin(j * 5),
      28 + 3 * Math.sin(j * 3.42 + phase),
      17 + 9 * Math.sin(j * 2),
      j * 2.4 + 0.04 * Math.sin(phase + j),
      0,
      7 * Math.min(1, amount * 2),
    );
    c.strokeStyle = j % 5 === 4 ? "#fff9e739" : ink;
    c.lineWidth = j < 16 ? 1.7 : 0.9;
    c.stroke();
  }
  if (pose === "redraw") return;
  c.fillStyle = paper;
  if (pose === "hurt" || pose === "hurtUp") {
    if (pose === "hurtUp") c.translate(-5, -9);
    line(c, "M-5 -9 L4 -4 L-5 1 M20 -9 L11 -4 L20 1", 3, paper);
    return;
  }
  if (pose === "lookUp") c.translate(-5, -10);
  for (const x of [0, 15]) {
    c.beginPath();
    c.ellipse(x, -4, 3.7, pose === "idle" && i === 6 ? 1 : 8, 0.15, 0, 7);
    c.fill();
  }
}
export function prepareArt(scene: Phaser.Scene, options: PageOptions) {
  paint(scene, "page", WIDTH, options.height, (c) => page(c, options));
  if (options.drill || options.arena) {
    for (let i = 0; i < REDRAW_FRAMES; i++)
      paint(scene, "redraw" + i, 112, 84, (c) => scribble(c, i, "redraw"));
    for (const full of [true, false]) {
      paint(scene, full ? "heart" : "erased", 32, 30, (c) => {
        const heart = new Path2D("M16 27 C12 22 2 16 3 9 S13 1 16 8 C21 -1 32 4 29 12 Q27 19 16 27Z");
        c.globalAlpha = full ? 1 : 0.23;
        c.lineWidth = 2.3;
        c.stroke(heart);
        c.translate(1, -1);
        c.globalAlpha *= 0.45;
        c.lineWidth = 1;
        c.stroke(heart);
        if (!full) return;
        c.clip(heart);
        c.globalAlpha = 0.86;
        for (let x = -30; x < 32; x += 3)
          line(c, `M${x} 30 l29 -31`, 1.8);
      });
    }
    paint(scene, "smudge", 84, 14, (c) => {
      c.globalAlpha = 0.13;
      for (let i = 0; i < 12; i++)
        line(c, `M${16 + 13 * Math.sin(i)} ${i + 1} l${48 + 6 * Math.cos(i)} -2`);
    });
  }
  for (const pose of ["idle", "run", "air", "dash", "hurt", "hurtUp", "lookUp"]) {
    const frames = pose === "run" ? RUN_FRAMES : pose === "idle" ? 8 : 1;
    for (let i = 0; i < frames; i++)
      paint(scene, pose + i, 112, 84, (c) => scribble(c, i, pose));
  }
  paint(scene, "star", 44, 44, (c) => {
    const star = new Path2D(
      "M22 3 L28 15 41 17 31 27 34 40 22 34 9 40 12 26 3 17 17 15Z",
    );
    c.lineWidth = 3;
    c.fillStyle = "#ffca42";
    c.fill(star);
    c.stroke(star);
  });
  paint(scene, "pinkStar", 40, 40, (c) => {
    c.lineWidth = 3;
    c.fillStyle = "#ff77ad";
    c.beginPath();
    c.arc(20, 20, 18, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = paper;
    const star = new Path2D("M20 7 L24 16 33 16 26 23 28 32 20 27 12 32 14 23 7 16 16 16Z");
    c.fill(star);
    c.lineWidth = 1.5;
    c.stroke(star);
  });
  paint(scene, "striped", 40, 40, (c) => {
    c.beginPath();
    c.arc(20, 20, 18, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.clip();
    line(c, "M-4 25L25 -4 M2 38L38 2 M15 44L44 15", 5, "#ffca42");
    c.restore();
    c.lineWidth = 3;
    c.stroke();
  });
  paint(scene, "dust", 6, 4, (c) => c.fillRect(0, 0, 6, 4));
}
