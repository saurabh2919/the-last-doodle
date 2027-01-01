import { setupGameDialog } from "../game-dialog.js";
import { levels, setupLevelLinks } from "../levels.ts";
import { readSettings } from "../settings.ts";

export function setupPlayPage(level, restart) {
  setupLevelLinks();
  document.body.classList.toggle("duel", !!level.boss);
  document.title = "The Last Doodle · " + level.title;
  document.querySelector("#game").setAttribute("aria-label", level.instructions);
  document.querySelector("#course").hidden = level === levels.course;
  document.querySelector("#mode").hidden = level === levels.parry;
  document.querySelector("#arena").hidden = !!level.boss;
  document.querySelector("#draw").hidden = level === levels.course;
  document.querySelector("#reset").onclick = restart;
  const settings = readSettings();
  document.querySelector("footer section").hidden = !settings.hints;
  const fps = document.querySelector("#fps");
  fps.hidden = !settings.fps;
  return fps;
}

export function setupResult(restart) {
  const menu = setupGameDialog("#duel-result", event => {
    if (event.code === "KeyR" && !event.repeat) restart();
  });
  menu.oncancel = event => event.preventDefault();
  menu.querySelector("#retry").onclick = restart;
  return menu;
}

export function showResult(menu, boss, won) {
  menu.classList.toggle("won", won);
  menu
    .querySelector("#result")
    .setAttribute("aria-label", won ? "Victory!" : "Erased!");
  menu.querySelector("#result-message").textContent = won
    ? boss.victoryLine
    : boss.defeatTaunt;
  menu.querySelector("#retry").textContent = won
    ? "R · Play again"
    : "R · Retry";
  menu.showModal();
}
