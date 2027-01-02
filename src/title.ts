import { setupGameDialog } from "./game-dialog.ts";
import { element } from "./ui/element.ts";
import { setupLevelLinks } from "./levels.ts";
import { agedPaper, wornEdges } from "./paper.ts";
import { scribble, REDRAW_FRAMES } from "./art.ts";
import { readSettings, saveSettings } from "./settings.ts";

setupLevelLinks();
const start = setupGameDialog("#start-game");
element("#play").onclick = () => start.showModal();
element(".corner", start).onclick = () => start.close();
const paper = element<HTMLCanvasElement>("#page").getContext("2d")!;
paper.scale(2, 2);
agedPaper(paper, { cover: true });
wornEdges(paper, 600);

// The pencil supplies the loose strand here, so omit the usual trailing lines.
const hero = element<HTMLCanvasElement>("#hero").getContext("2d")!;
const pencil = element<SVGElement>("#pencil");
const strand = element<SVGElement>("#strand");
hero.scale(6, 6);
hero.lineCap = hero.lineJoin = "round";
hero.fillStyle = hero.strokeStyle = "#212839";
function drawHero(frame: number, pose: string) {
  hero.clearRect(0, 0, 112, 84);
  hero.save();
  scribble(hero, frame, pose, false);
  hero.restore();
}

const motion = matchMedia("(prefers-reduced-motion: reduce)");
let idleTimer: number;
let drawingFrame: number;
function animateCover() {
  cancelAnimationFrame(drawingFrame);
  clearInterval(idleTimer);
  const start = performance.now();
  let previous = -1;
  function draw(now: number) {
    const progress = motion.matches ? 1 : Math.min(1, (now - start) / 1050);
    if (progress < 1) {
      const frame = Math.floor(progress * REDRAW_FRAMES);
      if (previous !== frame) drawHero(frame, "redraw");
      previous = frame;
      // Trace two loops around the knot, ending at the loose strand.
      const angle = 4 * Math.PI * progress - Math.PI / 4;
      const radius = 46 + 66 * progress;
      const x = 188 + radius * Math.cos(angle);
      const y = 340 + radius * Math.sin(angle) - 13 * progress;
      pencil.setAttribute("transform", `translate(${x} ${y})`);
      strand.style.opacity = String(Math.max(0, (progress - .95) * 20));
      drawingFrame = requestAnimationFrame(draw);
      return;
    }
    pencil.setAttribute("transform", "translate(267 248)");
    strand.style.opacity = "1";
    let frame = 0;
    function idle() {
      drawHero(frame, "idle");
      frame = (frame + 1) % 8;
    }
    idle();
    if (!motion.matches) idleTimer = setInterval(idle, 155);
  }
  draw(start);
}
motion.onchange = animateCover;
animateCover();

let panel = element("#home");
function showPanel(id: string) {
  const previous = panel.id;
  panel.hidden = true;
  panel = element("#" + id);
  panel.hidden = false;
  const focus = id === "home" ? panel.querySelector<HTMLElement>('[data-open="' + previous + '"]')
    : panel.querySelector<HTMLElement>("a, input");
  focus?.focus();
}
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-open]")) {
  button.onclick = () => showPanel(button.dataset.open!);
}
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && panel.id !== "home") showPanel("home");
});

const settings = readSettings();
for (const input of document.querySelectorAll<HTMLInputElement>("#settings input")) {
  const key = input.id;
  if (key !== "fps" && key !== "hints") continue;
  input.checked = settings[key];
  input.onchange = () => {
    settings[key] = input.checked;
    element("#settings small").textContent =
      saveSettings(settings) ? "" : "Couldn’t save settings.";
  };
}
