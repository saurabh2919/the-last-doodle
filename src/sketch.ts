// Shared with the standalone art studies, which also run directly from file://.
export function createSketch(c: CanvasRenderingContext2D) {
  const ink = "#212839",
    paper = "#fff9e7",
    white = "#fffef4",
    gold = "#ffca42",
    red = "#e9523e",
    teal = "#68bcb0",
    pink = "#ff679a";
  const pi = Math.PI;
  function local(x: number, y: number, angle: number, draw: () => void) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    draw();
    c.restore();
  }
  function shape(path: string | Path2D, fill: string | null, width = 4, color = ink) {
    const p = typeof path === "string" ? new Path2D(path) : path;
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke(p);
    }
  }
  function oval(x: number, y: number, w: number, h: number, fill: string | null, width = 4) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, 2 * pi);
    shape(p, fill, width);
  }
  function line(path: string, width = 4, color = ink) {
    shape(path, null, width, color);
  }
  // A single faint pencil edge ties the flat boss shapes together.
  function sketch(d: string, fill = ink, w = 4) {
    const p = new Path2D(d);
    shape(p, fill, w);
    local(-2, 2, 0.022, () => shape(p, null, 1.6, "#21283988"));
  }

  function professor(hit = 0, cast = 0, drawEyes?: () => void) {
    line("M-78 30 Q-179 116 -170 3 M81 20 Q177 119 172 1", 7);
    local(-170, 3, -0.64 + cast * 0.7, () => {
      sketch("M-12 -145 H12 V38 H-12Z", gold);
      for (let i = 0; i < 18; i++)
        line("M-11 " + (-142 + i * 10) + " h" + (i % 3 ? 6 : 12), 2);
    });
    oval(-170, 3, 18, 19, teal);
    oval(172, 1, 18, 19, teal);
    sketch("M0 -151 L152 96 H-152Z", teal, 6);
    for (let i = 0; i < 27; i++)
      line("M" + (-130 + i * 10) + " 94 v-" + (i % 5 ? 7 : 17), 2.5);
    sketch("M-60 -94 V-148 H60 V-94 Q0 -118 -60 -94");
    sketch("M-120 -149 L0 -187 L120 -149 L0 -118Z");
    line("M0 -150 L87 -140 V-91", 4, gold);
    sketch("M87 -99 Q69 -78 78 -62 L101 -63 Q101 -82 87 -99Z", gold);
    if (hit > 0.35)
      line(
        "M-51 -28 l21 21 m0 -21 l-21 21 M-7 -28 l21 21 m0 -21 l-21 21",
        5,
        ink,
      );
    else drawEyes?.();
    oval(6, -14, 29, 29, "#ffffff55", 6);
    line("M32 0 Q100 70 92 8", 3);
    c.strokeStyle = gold;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(6, -14, 29, 0, 2 * pi);
    c.stroke();
    sketch(
      "M-15 14 C-45 -3 -74 57 -115 9 Q-90 79 -15 36 Q64 75 95 6 C50 48 12 -3 -15 14Z",
    );
    line("M-16 13 Q-74 57 -104 24 M-10 14 Q48 52 80 25", 2, paper);
    sketch("M-15 63 L-46 48 L-45 79 L-15 69 L17 79 L17 48Z", red, 3);
  }

  return { ink, paper, white, gold, red, teal, pink, local, shape, oval, line, sketch, professor };
}
