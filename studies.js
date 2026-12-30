// Coordinates use a 1100 x 500 page. Each character has its own local origin.
const c = document.querySelector("canvas").getContext("2d");
const ink = "#212839",
  paper = "#fff9e7",
  white = "#fffef4",
  gold = "#ffca42",
  red = "#e9523e",
  teal = "#68bcb0",
  pink = "#ff679a";
const pi = Math.PI,
  sin = Math.sin;
c.scale(2, 2);
c.lineCap = c.lineJoin = "round";
function local(x, y, angle, draw) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  draw();
  c.restore();
}
function shape(path, fill, width = 4, color = ink) {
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
function oval(x, y, w, h, fill, width = 4) {
  const p = new Path2D();
  p.ellipse(x, y, w, h, 0, 0, 2 * pi);
  shape(p, fill, width);
}
function line(path, width = 4, color = ink) {
  shape(path, null, width, color);
}
function text(str, x, y, size, color = ink) {
  c.fillStyle = color;
  c.font = "bold italic " + size + "px Georgia";
  c.textAlign = "center";
  c.fillText(str, x, y);
}
// A single faint pencil edge ties the flat boss shapes together.
function sketch(d, fill = ink, w = 4) {
  const p = new Path2D(d);
  shape(p, fill, w);
  local(-2, 2, 0.022, () => shape(p, null, 1.6, "#21283988"));
}
function knot(x, y, w, h, t) {
  local(x, y, 0, () => {
    c.scale(w / 80, h / 80);
    oval(0, 0, 74, 73, ink, 0);
    const phase = Math.floor(t * 9);
    for (let i = 0; i < 53; i++) {
      const a = i * 2.4 + 0.04 * sin(phase + i);
      const p = new Path2D();
      p.ellipse(
        6 * sin(3 * i),
        6 * sin(5 * i),
        80 + 9 * sin(i * 3.42 + phase * 0.35),
        49 + 28 * sin(i * 2),
        a,
        0,
        pi * 2,
      );
      shape(
        p,
        null,
        i < 22 ? 4 : 1.8,
        i < 32 ? ink : i % 4 ? "#171822b3" : "#fff9e733",
      );
    }
  });
}
function gaze(x, y, t, angry = false, color = white) {
  const blink = Math.min(1, Math.abs(((t + 1) % 3.6) - 1.65) * 14);
  for (const s of [-1, 1])
    local(x + s * 22, y, angry ? -s * 0.55 : 0.17, () => {
      oval(0, 0, angry ? 16 : 10, 2 + blink * (angry ? 6 : 19), color, 0);
    });
}
function hero(t, parry, draw) {
  local(248, 403, 0, () => {
    oval(0, 0, 88, 6, "#21283933", 0);
    const bob = 5 * sin(t * 4);
    for (const s of [-1, 1]) {
      line("M" + s * 25 + " -57 Q" + s * 26 + " -25 " + s * 38 + " -6", 9);
      oval(s * 38 + 6, -5, 16, 6, ink, 1);
    }
    local(parry * 19, -116 + bob, -0.09 + parry * 0.21, () => {
      // A loose end trails behind Scribble like an unfinished pencil stroke.
      local(-53, -18, 0.12 * sin(t * 4), () => {
        line("M0 0 C-85 -85 -50 63 -8 0 Q-73 -32 -91 -86 Q-92 -44 -46 -49", 3);
        line("M-12 7 Q-82 21 -96 -41 M-80 -75 l-9 -17", 1.8);
      });
      c.scale(1 + 0.15 * parry, 1 - 0.15 * parry);
      knot(0, 0, 82, 81, t);
      gaze(20, -9, t);
    });
    if (parry > 0)
      local(12, -120, 0, () => {
        c.scale(0.77 + 0.23 * parry, 0.8 + 0.2 * parry);
        for (let i = 0; i < 4; i++)
          oval(0, 0, 102 + i * 2, 111 - i * 3, null, i === 1 ? 5 : 1.7);
      });
    if (draw > 0) {
      const x = 132 - 260 * clamp(((t % 4) - 0.25) / 1.1);
      line(
        "M25 -135 Q" +
          (x + 85) +
          " " +
          (-150 - draw * 45) +
          " " +
          x +
          " " +
          (-135 - draw * 168),
        5,
      );
    }
  });
}
function professor(t, hit, cast) {
  local(847 + hit * 23, 254 + 9 * sin(t * 3), hit * 0.2, () => {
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
    else gaze(-17, -14, t, true, ink);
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
  });
}
function pirate(t) {
  for (let i = -2; i <= 2; i++)
    local(i * 29, 30, -i * 0.24, () => {
      const d = "M0 0 Q-35 60 6 79 T" + (25 + 10 * sin(t * 3 + i)) + " 48";
      line(d, 20);
      line(d, 3, "#8aafcf");
    });
  oval(0, 0, 90, 72, "#93c5de");
  sketch(
    "M-144 -88 Q-84 -51 -59 -110 Q0 -181 59 -110 Q84 -51 144 -88 L90 -29 Q0 -56 -90 -29Z",
    "#4577ad",
  );
  oval(0, -94, 20, 17, paper);
  line("M-7 -96v5 M7 -96v5", 7);
  line("M-22 -75 l44 12 M22 -75 l-44 12", 4, paper);
  gaze(0, -4, t, true, ink);
  line("M-79 -28 L27 0 L80 -25", 5);
  oval(23, -3, 21, 19, ink);
  line("M-25 32 Q0 48 33 23", 5);
}
function nightmare(t) {
  for (const s of [-1, 1])
    local(s * 62, -48, s * 0.25, () => {
      oval(0, -35, 42, 46, "#dd9d70");
      oval(0, -35, 25, 29, "#d97978");
      line("M-12 -46 l24 22 m0 -22 l-24 22", 6);
    });
  oval(0, 0, 106, 95, "#dd9d70");
  gaze(0, -15, t, false, ink);
  oval(0, 11, 11, 7, ink);
  line("M-67 13 Q0 90 67 13", 4, ink);
  for (let i = -4; i <= 4; i++)
    line("M" + i * 14 + " " + (40 - i * i * 1.65) + " l5 19", 4, ink);
}
function sheriff(t) {
  sketch("M-76 -55 H76 L65 42 L0 74 L-65 42Z", "#f2c282");
  sketch("M-84 29 Q0 75 82 29 L12 128Z", red);
  sketch(
    "M-161 -70 Q-102 -28 -76 -65 L-59 -142 Q-34 -156 0 -129 Q48 -155 59 -136 L79 -61 Q118 -29 161 -76 Q134 -2 0 -27 Q-134 -4 -161 -70Z",
    "#c78c56",
  );
  line("M-68 -75 Q0 -54 68 -75", 13);
  sketch(
    "M0 -95 L8 -75 L30 -75 L13 -61 L20 -38 L0 -51 L-20 -38 L-13 -61 L-30 -75 L-8 -75Z",
    gold,
    2,
  );
  gaze(0, 3, t, true, ink);
}
function dragon(t) {
  line(
    "M-157 -105 H145 M-150 -60 H137 M-80 -155 V126 M-31 -138 V144",
    1.4,
    "#63627188",
  );
  c.setLineDash([6, 7]);
  line("M42 -32 Q150 -84 167 92 L102 38 L63 81Z", 3);
  c.setLineDash([]);
  sketch("M-46 -31 L-103 -142 L-9 -72 L90 -145 L47 -35Z", "#91a584");
  sketch("M-52 9 L-66 -55 L7 -76 L76 -42 L65 36 L-21 79 L-129 77 L-134 32Z", "#91bd88");
  oval(-111, 44, 5, 4, ink, 1);
  line("M-129 60 L-30 54 M-109 58 l10 19 8 -20 M-65 57 l8 15 8 -15", 3, ink);
  gaze(-22, -16, t, true, ink);
}
function eraser(t) {
  local(0, -7, 0.28, () => {
    sketch("M-103 -104 H76 L108 -73 V121 H-72 L-103 92Z", "#b7aea4");
    sketch("M-103 -104 H76 V92 H-103Z", paper);
    sketch("M-103 -104 H76 V-38 H-103Z", "#e98c86");
    line("M-42 53 Q-15 32 13 53", 6);
    gaze(-14, 7, t, true, ink);
    for (let i = 0; i < 7; i++)
      line(
        "M" + (-95 + i * 25) + " 90 l-18 " + (16 + 14 * sin(i + t)),
        6,
        "#aaa297",
      );
  });
}
const bosses = [professor, pirate, nightmare, sheriff, dragon, eraser];
const names = [
  "Professor Geometry",
  "Captain Blackink",
  "Mr. Peekaboo",
  "Sheriff Six-Shades",
  "Half-Drawn Dragon",
  "The Great Eraser",
];
function lineup(t) {
  c.fillStyle = paper;
  c.fillRect(0, 0, 1100, 500);
  for (let y = 0; y < 500; y += 25) line("M0 " + y + "h1100", 1, "#a3c4d485");
  bosses.forEach((draw, i) => {
    const x = 190 + (i % 3) * 360,
      y = 125 + Math.floor(i / 3) * 245;
    local(x, y + 4 * sin(t * 3 + i), 0, () => {
      c.scale(0.56, 0.56);
      if (!i) c.translate(-847, -231);
      draw(t, 0, 0);
    });
    text(names[i], x, y + 100, 25);
  });
}
function page() {
  c.fillStyle = paper;
  c.fillRect(0, 0, 1100, 500);
  for (let i = 24; i < 500; i += 32)
    line("M0 " + i + "h1100", 1.3, "#a3c4d485");
  line("M68 0V500 M74 0V500", 1.5, "#e77d7a85");
  for (let y = 60; y < 500; y += 128) oval(32, y, 10, 10, "#d5cbb8", 0);
  c.save();
  c.globalAlpha = 0.26;
  local(169, 90, -0.22, () => text("x² + y²", 0, 0, 30));
  local(977, 418, 0.12, () => text("π ≈ 3.14", 0, 0, 24));
  line(
    "M430 348 l38 -62 31 62 Z M439 348 v-9 h9 v9 M539 91 q51 -54 80 0 h-80 l59 -44 M124 232 l4 17 17 4 -17 4 -4 17 -4 -17 -17 -4 17 -4Z",
    2.5,
  );
  oval(581, 91, 39, 39, null, 2);
  c.restore();
  line("M94 404 Q408 399 719 404 T1070 403", 4);
  for (let i = 105; i < 1060; i += 13)
    line("M" + i + " 407 l-7 " + (4 + 4 * sin(i)), 1.6);
  oval(851, 394, 115, 6, "#22293920", 0);
}
function burst(x, y, r) {
  local(x, y, 0, () => {
    for (let i = 0; i < 10; i++) {
      c.rotate(pi / 5);
      line("M0 " + r + "v17", 4, i % 2 ? red : ink);
    }
  });
}
const clamp = (n) => Math.min(1, Math.max(0, n));
function frame(t) {
  if (scene === 3) return lineup(t);
  page();
  const u = t % 4,
    parry = scene === 1,
    shield = scene === 2;
  const punch = parry ? clamp(1 - Math.abs(u - 1.7) * 4) : 0;
  const hit = parry ? clamp(1 - Math.abs(u - 2.65) * 3) : 0;
  const drawing = shield ? clamp(Math.min(u * 3, (1.55 - u) * 4)) : 0;
  professor(t, hit, scene ? clamp(1 - Math.abs(u - 0.55) * 2) : 0);
  hero(t, punch, drawing);
  if (scene) {
    const amount = parry
      ? 0.35 + 0.65 * clamp((u - 1.7) * 3)
      : 1 - 0.65 * clamp((u - 0.25) / 1.1);
    text("Ink", 785, 463, 23);
    shape("M819 446 h170 v18 h-170 Z", white, 3);
    c.fillStyle = teal;
    c.fillRect(822, 449, 164 * amount, 12);
  }
  if (!scene) {
    text("Scribble", 248, 461, 35);
    text("Professor Geometry", 850, 461, 33);
    local(508, 221, -0.13, () => {
      text("vs.", 0, 0, 64, red);
      line("M-41 12 Q-11 6 43 13 M-22 19 L25 16", 3, red);
    });
  } else if (parry) {
    if (u > 0.5 && u < 2.65) {
      const returning = u > 1.7;
      const f = returning ? (u - 1.7) / 0.95 : (1.7 - u) / 1.2;
      const x = 390 + 320 * f,
        y =
          271 -
          (returning ? 54 : 118) * f -
          (returning ? 85 : 20) * sin(pi * f);
      local(x, y, 0, () => {
        line(
          returning ? "M-34 5 h-46 M-36 15 h-23" : "M35 0 h55 M33 -10 h27",
          4,
          red,
        );
        oval(0, 0, 26, 26, pink);
        shape(
          "M0 -18 L5 -6 18 -5 8 4 11 17 0 10 -11 17 -8 4 -18 -5 -5 -6Z",
          white,
          2,
        );
      });
    }
    if (punch > 0.5) burst(390, 271, 36);
    if (hit) burst(720, 210, 45);
    text(
      u < 1.45
        ? "Watch the star"
        : u < 2
          ? "Parry!"
          : u < 2.65
            ? "Return to sender"
            : "One hit!",
      550,
      463,
      30,
    );
  } else {
    const progress = clamp((u - 0.25) / 1.1);
    if (u < 3.35 && progress) {
      const x = 380 - 260 * progress;
      line("M380 96 L" + x + " " + (96 + progress * 10), 8);
      line("M380 102 L" + x + " " + (102 + progress * 9), 2);
      if (progress < 1) oval(x, 96 + progress * 10, 7, 7, gold, 2);
    }
    for (let i = 0; i < 5; i++) {
      const x = 145 + 52 * i,
        v = u - 1.25 - 0.21 * i;
      if (v < 0) {
        if (u > 0.12) text("!", x, 38, 26, red);
        continue;
      }
      if (v > 0.75) continue;
      const y = v < 0.5 ? -30 + v * v * 420 : 75 - (v - 0.5) * 430;
      local(x, y, v > 0.5 ? (v - 0.5) * 10 : 0, () => {
        shape("M-20 -19 H20 L0 22Z", ink);
        line("M-11 -12 H11 M-6 -3 H6", 4, gold);
      });
      if (Math.abs(v - 0.5) < 0.06) burst(x, 87, 18);
    }
    text(
      u < 1.35 ? "Draw a roof" : u < 3 ? "Block the rain" : "The line fades",
      550,
      463,
      30,
    );
  }
}
const notes = [
  "Scribble, a discarded drawing, faces the professor on the first page of the sketchbook.",
  "The professor fires a starred ball. Scribble times a parry to send it back and recover ink.",
  "Striped triangles cannot be parried. Scribble spends ink to sketch a temporary roof.",
  "Six bosses from six sketchbook pages. Only Scribble can unravel into a pencil line.",
];
const tabs = [...document.querySelectorAll("nav button")],
  pause = document.querySelector("#pause");

let scene = 0,
  time = 0,
  last = performance.now(),
  paused =
    matchMedia("(prefers-reduced-motion: reduce)").matches;
function select(i) {
  scene = i;
  document.querySelector("header small").textContent =
    i === 3 ? "Boss sketches / All six pages" : "01 / The Forgotten Classroom";
  time = paused ? [0, 1.7, 1.75, 0][i] : 0;
  tabs.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
  document.querySelector("p").textContent = notes[i];
  frame(time);
}
tabs.forEach((b, i) => (b.onclick = () => select(i)));
function label() {
  pause.textContent = paused ? "Play" : "Pause";
}
pause.onclick = () => {
  paused = !paused;
  label();
};
function animate(now) {
  if (!paused) {
    time += Math.min(0.05, (now - last) / 1000);
    frame(time);
  }
  last = now;
  requestAnimationFrame(animate);
}
select(0);
label();
requestAnimationFrame(animate);
