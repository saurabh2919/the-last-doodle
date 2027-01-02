import type { Boss } from "../shared/interfaces/boss.ts";
import type { Level } from "../shared/interfaces/level.ts";
import { element } from "./element.ts";
import { setupGameDialog } from "../game-dialog.ts";
import { levels, setupLevelLinks } from "../levels.ts";
import { readSettings } from "../settings.ts";

export function setupPlayPage(level: Level, restart: () => void) {
  setupLevelLinks();
  document.body.classList.toggle("duel", !!level.boss);
  document.title = "The Last Doodle · " + level.title;
  element("#game").setAttribute("aria-label", level.instructions);
  element("#course").hidden = level === levels.course;
  element("#mode").hidden = level === levels.parry;
  element("#arena").hidden = !!level.boss;
  element("#draw").hidden = level === levels.course;
  element("#reset").onclick = restart;
  const settings = readSettings();
  element("footer section").hidden = !settings.hints;
  const fps = element("#fps");
  fps.hidden = !settings.fps;
  return fps;
}

export function setupResult(restart: () => void) {
  const menu = setupGameDialog("#duel-result", event => {
    if (event.code === "KeyR" && !event.repeat) restart();
  });
  menu.oncancel = event => event.preventDefault();
  element("#retry", menu).onclick = restart;
  return menu;
}

export function showResult(menu: HTMLDialogElement, boss: Boss, won: boolean) {
  menu.classList.toggle("won", won);
  element("#result", menu)
    .setAttribute("aria-label", won ? "Victory!" : "Erased!");
  element("#result-message", menu).textContent = won
    ? boss.victoryLine
    : boss.defeatTaunt;
  element("#retry", menu).textContent = won
    ? "R · Play again"
    : "R · Retry";
  menu.showModal();
}
