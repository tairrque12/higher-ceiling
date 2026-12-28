import type { KeyboardEvent } from "react";

/** Return moves to the next field, and sends the form from the last one. A box for longer writing keeps its new lines unless it asks otherwise with enterKeyHint. */
export function onReturn(e: KeyboardEvent<HTMLFormElement>) {
  const at = e.target as HTMLInputElement | HTMLTextAreaElement;
  // While an accent or a character is being composed, Return belongs to the keyboard. Safari only says so with 229.
  if (e.key !== "Enter" || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
  const fields = [...e.currentTarget.querySelectorAll<HTMLElement>(".field input, .field textarea")], i = fields.indexOf(at);
  if (i < 0 || (at.tagName === "TEXTAREA" && !at.enterKeyHint)) return;
  e.preventDefault();
  // Holding the key down must not run through the whole form.
  if (e.repeat) return;
  if (fields[i + 1]) fields[i + 1]!.focus(); else e.currentTarget.requestSubmit();
}
