const key = "last-doodle.display";

export function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return { fps: saved?.fps !== false, hints: saved?.hints !== false };
  } catch {
    return { fps: true, hints: true };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(key, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
