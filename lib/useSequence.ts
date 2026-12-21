"use client";

import { useEffect, useState } from "react";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

/**
 * A timer-driven sequence of steps. Each step lasts one item in `steps`
 * (in milliseconds). After the last step the card holds, then either
 * loops or stops. When `playing` is false, every step is shown at once.
 * Returns how many steps have completed in this pass.
 */
export function useSequence(
  steps: number[],
  playing: boolean,
  loop: boolean,
  holdMs: number,
  token: number,
): number {
  const stepsKey = steps.join(",");
  const fullStep = steps.length;
  // Start with the finished card so the first paint is complete. The effect
  // below starts the sequence after mount when playback is on.
  const [step, setStep] = useState(fullStep);

  useEffect(() => {
    if (!playing) {
      setStep(fullStep);
      return;
    }

    const durations = stepsKey
      .split(",")
      .filter((part) => part.length > 0)
      .map((part) => Number(part));

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let index = 0;

    setStep(0);

    const schedule = (delay: number) => {
      timer = setTimeout(() => {
        if (cancelled) return;
        if (index < durations.length) {
          index += 1;
          setStep(index);
          schedule(durations[index] ?? holdMs);
          return;
        }
        if (loop) {
          index = 0;
          setStep(0);
          schedule(durations[0] ?? holdMs);
          return;
        }
        setStep(fullStep);
      }, delay);
    };

    schedule(durations[0] ?? holdMs);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [stepsKey, playing, loop, holdMs, token, fullStep]);

  return step;
}
