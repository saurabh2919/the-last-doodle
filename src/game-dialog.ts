import { element } from "./ui/element.ts";
// Keep Enter available on the default action without drawing a ring on open.
export function setupGameDialog(selector: string, onKey?: (event: KeyboardEvent) => void) {
  const dialog = element<HTMLDialogElement>(selector);
  function usePointer() {
    dialog.classList.remove("keyboard-nav");
  }
  dialog.onpointermove = usePointer;
  dialog.onpointerleave = usePointer;
  dialog.onclose = usePointer;
  dialog.onkeydown = event => {
    // Keep menu keystrokes out of Phaser's gameplay input queue.
    event.stopPropagation();
    if (event.key === "Tab") dialog.classList.add("keyboard-nav");
    onKey?.(event);
  };
  return dialog;
}
