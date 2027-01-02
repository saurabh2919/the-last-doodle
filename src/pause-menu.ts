import type { GameScene } from "./shared/interfaces/scene.ts";
import type { Level } from "./shared/interfaces/level.ts";
import { element } from "./ui/element.ts";
import { levels } from "./levels.ts";
import { setupGameDialog } from "./game-dialog.ts";

// DOM controls stay usable while Phaser has suspended scene input and physics.
export function setupPauseMenu(scene: GameScene, level: Level) {
  const tutorial = level === levels.tutorial;
  const menu = setupGameDialog("#pause-menu", event => {
    if (tutorial && event.code === "KeyR" && !event.repeat) restartTutorial();
  });
  const pause = element("#pause");
  const change = element<HTMLAnchorElement>("#switch-mode", menu);
  const restart = element("#restart-tutorial", menu);
  change.hidden = tutorial;
  restart.hidden = !tutorial;
  if (tutorial) {
    restart.onclick = restartTutorial;
  } else {
    const other = level === levels.course ? levels.parry : levels.course;
    change.href = other.href;
    change.textContent = scene.boss ? "Practice Arena" : other.name;
  }
  element("#current-mode", menu).textContent = level.name;

  function open() {
    if (menu.open || scene.result?.open || (scene.boss && (!scene.health?.hp || !scene.boss.health.hp))) return;
    scene.drawing?.cancel();
    scene.sys.pause();
    menu.showModal();
  }

  function restartTutorial() {
    resume();
    scene.resetRun();
  }

  function resume() {
    if (!menu.open) return;
    // Phaser's frame timestamps keep advancing while scene updates are paused.
    scene.pausedMs += scene.game.loop.now - scene.time.now;
    menu.close();
    pause.blur();
    scene.sys.resume();
  }

  if (scene.boss && document.fullscreenEnabled) {
    const page = element("main");
    function toggleFullscreen(event: KeyboardEvent) {
      if (event.code !== "KeyF" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const change = document.fullscreenElement ? document.exitFullscreen() : page.requestFullscreen();
      change.catch(error => {
        console.warn("Fullscreen unavailable", error);
      });
    }
    document.addEventListener("keydown", toggleFullscreen, true);
    scene.events.once("shutdown", () => document.removeEventListener("keydown", toggleFullscreen, true));
  }

  pause.onclick = open;
  function onKey(event: KeyboardEvent) {
    if (event.key !== "Escape" || scene.result?.open) return;
    // Prevent the same Esc from immediately dismissing a newly opened dialog.
    event.preventDefault();
    if (event.repeat) return;
    if (menu.open) resume();
    else open();
  }
  document.addEventListener("keydown", onKey, true);
  scene.events.once("shutdown", () => document.removeEventListener("keydown", onKey, true));
  menu.oncancel = event => {
    event.preventDefault();
    resume();
  };
  element("#resume", menu).onclick = resume;
}
