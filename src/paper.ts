import { WIDTH, HEIGHT, HUD_HEIGHT, FLOOR } from "./shared/constants/arena.ts";

// Local seed keeps the paper identical on reload without changing combat rolls.
export function agedPaper(c: CanvasRenderingContext2D, { cover = false } = {}) {
  let seed = 71;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const wash = c.createRadialGradient(480, 300, 80, 480, 300, 565);
  wash.addColorStop(0, "#fff9e8");
  wash.addColorStop(0.76, "#fbf0d2");
  wash.addColorStop(1, "#efdbad");
  c.fillStyle = wash;
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.save();
  for (let i = 0; i < 26000; i++) {
    c.fillStyle = i % 2 ? "#8853200e" : "#ffffff4a";
    c.fillRect(random() * WIDTH, random() * HEIGHT, 0.4 + random() * 2, random() + 0.2);
  }
  // Small spots of oxidation concentrate near the margins.
  for (let i = 0; i < 580; i++) {
    const edge = 100 * random() ** 2;
    c.fillStyle = i % 3 ? "#a1652014" : "#a165200a";
    c.beginPath();
    c.arc(i % 2 ? edge : WIDTH - edge, random() * HEIGHT, 0.4 + random() ** 4 * 5, 0, 7);
    c.fill();
  }
  c.lineWidth = 1;
  c.strokeStyle = "#6896aa48";
  c.beginPath();
  for (let y = cover ? 20 : HUD_HEIGHT + 28; y < (cover ? HEIGHT : FLOOR); y += 28) {
    c.moveTo(0, y);
    c.lineTo(WIDTH, y);
  }
  c.stroke();
  c.strokeStyle = "#ca5c4d80";
  c.stroke(new Path2D(cover ? "M57 0v600 M61 0v600" : "M57 48v524 M61 48v524"));
  c.lineWidth = 2;
  c.strokeStyle = "#584332bb";
  if (!cover) c.stroke(new Path2D("M0 48Q300 46 570 48T960 48 M127 13l-1 23"));
  c.fillStyle = "#42362c";
  for (let y = 104; y < FLOOR; y += 140) {
    c.beginPath();
    c.arc(23, y, 7, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#fff9e7";
    c.stroke();
  }
  c.restore();
}

// Ragged side edges with a few shallow notches and exposed pale fibres.
export function wornEdges(c: CanvasRenderingContext2D, bottom = FLOOR) {
  for (const side of [1, -1]) {
    c.save();
    if (side < 0) {
      c.translate(WIDTH, 0);
      c.scale(-1, 1);
    }
    const cuts = side > 0 ? [127, 342, 478] : [81, 278, 407];
    const path = new Path2D("M-5 0");
    for (let y = 0; y <= bottom; y++) {
      let x = 2 + Math.sin(y * 4) + Math.sin(y * 0.11);
      for (const cut of cuts) {
        const d = y - cut;
        x += Math.max(0, 1 - Math.abs(d) / (d < 0 ? 7 : 3)) * (cut % 9 + 8);
      }
      path.lineTo(x, y);
    }
    path.lineTo(-5, bottom);
    c.lineWidth = 4;
    c.strokeStyle = "#fff9e3";
    c.stroke(path);
    c.fillStyle = "#42362c";
    c.fill(path);
    c.restore();
  }
}
