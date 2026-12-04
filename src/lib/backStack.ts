// Android back button support: open dialogs register a handler; the most recent one
// handles "back" first. Without dialogs, the app navigates back or goes to the background.
type Handler = () => void;
const stack: Handler[] = [];

export function pushBackHandler(h: Handler): () => void {
  stack.push(h);
  return () => {
    const i = stack.lastIndexOf(h);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** Runs the topmost handler. Returns false when nothing consumed the press. */
export function handleBack(): boolean {
  const h = stack.at(-1);
  if (!h) return false;
  h();
  return true;
}
