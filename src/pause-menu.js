import { setupGameDialog } from "./game-dialog.js";

// DOM controls stay usable while Phaser has suspended scene input and physics.
export function setupPauseMenu(scene, drill) {
  const menu = setupGameDialog("#pause-menu");
  const pause = document.querySelector("#pause");
  const other = document.querySelector(drill ? "#course" : "#mode");
  const change = menu.querySelector("#switch-mode");
  change.href = other.href;
  change.textContent = scene.boss ? "Practice Arena" : other.textContent;
  menu.querySelector("#current-mode").textContent = scene.boss ? "Boss arena" : drill ? "Parry practice" : "Star course";

  function open() {
    if (menu.open || scene.result?.open || (scene.boss && (!scene.health.hp || !scene.boss.health.hp))) return;
    scene.drawing?.cancel();
    scene.sys.pause();
    menu.showModal();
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
    const page = document.querySelector("main");
    function toggleFullscreen(event) {
      if (event.code !== "KeyF" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const change = document.fullscreenElement ? document.exitFullscreen() : page.requestFullscreen();
      change.catch(error => {
        console.warn("Fullscreen unavailable", error);
      });
    }
    document.addEventListener("keydown", toggleFullscreen, true);
    scene.events.once("shutdown", () => document.removeEventListener("keydown", toggleFullscreen, true));
  }

  if (scene.boss) {
    document.querySelector("#arena-pause").onclick = open;
  }
  pause.onclick = open;
  function onKey(event) {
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
  menu.querySelector("#resume").onclick = resume;
}
