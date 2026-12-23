// The choices extension point: a galge-style set of replies the user can
// pick from, shown above the dialogue window. Picking one sends its text
// as the user's message, like typing it and sending.
//
// The talk core does not send choices yet. Anything that can run code in
// the page — a future server field, a host bridge — offers them by calling
// showChoices(), or by dispatching a window event:
//
//   window.dispatchEvent(new CustomEvent("inari:choices", {
//     detail: { choices: [{ label: "うん、行く", text: "うん、行くよ" }] },
//   }));
//
// The standalone demo in demo/ has its own copy of this idea, wired to its
// script, so the shape of the thing can be seen there.
import { useSyncExternalStore } from "react";

export type Choice = { label: string; text: string };

let choices: Choice[] = [];
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function showChoices(next: Choice[]) {
  choices = next.slice(0, 4);
  emit();
}

export function clearChoices() {
  if (choices.length === 0) return;
  choices = [];
  emit();
}

export function useChoices(): Choice[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => choices,
    () => choices,
  );
}

if (typeof window !== "undefined") {
  window.addEventListener("inari:choices", (event) => {
    const detail = (event as CustomEvent).detail as { choices?: Choice[] } | undefined;
    if (Array.isArray(detail?.choices)) showChoices(detail.choices);
  });
}
