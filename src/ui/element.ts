// Missing required controls should fail at setup, with the selector in the error.
export function element<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error("Missing game element " + selector);
  return found;
}
