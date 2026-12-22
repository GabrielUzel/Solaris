import { useEffect, useRef } from "react";

type Options = {
  ctrl?: boolean;
  enabled?: boolean;
};

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}

function hasOpenDialog() {
  return document.querySelector("[data-overlay]") !== null;
}

/**
 * Atalho de teclado global. Atalhos sem Ctrl são ignorados enquanto o foco
 * está num campo de texto ou há um modal/drawer aberto.
 */
export function useHotkey(
  key: string,
  handler: (event: KeyboardEvent) => void,
  { ctrl = false, enabled = true }: Options = {},
) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== key.toLowerCase()) return;
      if (event.altKey || event.shiftKey) return;

      const withCtrl = event.ctrlKey || event.metaKey;
      if (withCtrl !== ctrl) return;
      if (!ctrl && (isTypingTarget(event.target) || hasOpenDialog())) return;

      event.preventDefault();
      handlerRef.current(event);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [key, ctrl, enabled]);
}
