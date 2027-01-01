const key = "last-doodle.display";

export interface DisplaySettings {
  fps: boolean;
  hints: boolean;
}

export function readSettings(): DisplaySettings {
  try {
    const saved: Partial<DisplaySettings> | null = JSON.parse(localStorage.getItem(key) ?? "null");
    return { fps: saved?.fps !== false, hints: saved?.hints !== false };
  } catch {
    return { fps: true, hints: true };
  }
}

export function saveSettings(settings: DisplaySettings): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
