"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { keyboardFit, scrollToShow, type KeyboardFit } from "@/lib/keyboard-fit";

/** Phones and tablets: typing there brings up a keyboard that covers half the screen. */
export const hasTouchKeyboard = () => window.matchMedia("(pointer: coarse)").matches;

/** For forms in a drawer: there, no field takes the focus by itself, or the keyboard covers the form. */
export const useTouchKeyboard = () => useState(hasTouchKeyboard)[0];

const NOT_TYPED_IN = "[type=radio], [type=checkbox], [type=button], [type=submit]";
const isTextField = (el: unknown): el is HTMLElement =>
  (el instanceof HTMLInputElement && !el.matches(NOT_TYPED_IN)) ||
  el instanceof HTMLTextAreaElement;

/** Longer than any keyboard takes to come up. */
const KEYBOARD_WAIT_MS = 1000;
/** The part of the screen a keyboard usually takes, until we have seen this phone's own. */
const USUAL_KEYBOARD = 0.42;
let lastKeyboard: number | null = null;

/**
 * Keeps a bottom drawer still while the phone's keyboard is up. The drawer stays where it is and
 * sets two lengths on itself: `--kb-covered`, the part of it behind the keyboard (to use as bottom
 * padding), and `--kb-shifted`, how far the phone moved the page (to take off its height). Only the
 * fields scroll.
 */
export function useKeyboardFit() {
  const [drawer, drawerRef] = useState<HTMLElement | null>(null);
  const isUp = useRef(false);

  useEffect(() => {
    const visible = window.visualViewport;
    if (!drawer || !visible || !hasTouchKeyboard()) return;
    const pageY = window.scrollY;
    let waiting: number | undefined;

    const show = (field: unknown) => {
      if (!isTextField(field) || !drawer.contains(field)) return;
      const area = field.closest("[data-drawer-fields]");
      area?.scrollBy({
        top: scrollToShow(area.getBoundingClientRect(), field.getBoundingClientRect()),
        behavior: "instant",
      });
    };

    const showFocused = () => show(document.activeElement);

    const apply = (fit: KeyboardFit | null) => {
      isUp.current = !!fit;
      drawer.style.setProperty("--kb-covered", `${fit?.covered ?? 0}px`);
      drawer.style.setProperty("--kb-shifted", `${fit?.shifted ?? 0}px`);
    };

    const measure = () => {
      const fit = keyboardFit(window.innerHeight, visible);
      // Still on its way up: keep the space we made for it.
      if (!fit && waiting) return;
      window.clearTimeout(waiting);
      waiting = undefined;
      if (fit) lastKeyboard = fit.covered + fit.shifted;
      apply(fit);
      if (fit) showFocused();
    };

    // Runs just before a tapped field gets focus. With the space already made, the field is never
    // behind the keyboard, so the phone has no reason to move the page.
    const makeSpace = (event: MouseEvent) => {
      if (isUp.current || !isTextField(event.target)) return;
      const covered = Math.round(lastKeyboard ?? window.innerHeight * USUAL_KEYBOARD);
      apply({ covered, shifted: 0 });
      show(event.target);
      waiting = window.setTimeout(() => {
        waiting = undefined;
        measure();
      }, KEYBOARD_WAIT_MS);
    };

    drawer.addEventListener("mousedown", makeSpace);
    drawer.addEventListener("focusin", showFocused);
    visible.addEventListener("resize", measure);
    visible.addEventListener("scroll", measure);
    return () => {
      window.clearTimeout(waiting);
      drawer.removeEventListener("mousedown", makeSpace);
      drawer.removeEventListener("focusin", showFocused);
      visible.removeEventListener("resize", measure);
      visible.removeEventListener("scroll", measure);
      isUp.current = false;
      // iPhones can scroll the page behind the drawer while typing.
      if (window.scrollY !== pageY) window.scrollTo({ top: pageY, behavior: "instant" });
    };
  }, [drawer]);

  const hideKeyboard = useCallback(() => {
    if (isUp.current && document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  }, []);

  return { drawerRef, hideKeyboard };
}
