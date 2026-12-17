import { useEffect, useState } from "react";
import { Ease, tween } from "@/lib/tween";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

interface UseCountUpOptions {
  /** Final value to reach. */
  end: number;
  /** Start the animation only when true (typically tied to visibility). */
  start: boolean;
  /** Duration in milliseconds. */
  duration?: number;
  /** Delay before the animation begins. */
  delay?: number;
}

/**
 * Visibility-triggered counter driven by the shared TweenJS-style engine:
 * a wait → call → to sequence with a soft cubic-out settle. It animates from
 * zero only once the section is visible, and jumps straight to the final value
 * when the visitor prefers reduced motion.
 */
export const useCountUp = ({
  end,
  start,
  duration = 1500,
  delay = 0,
}: UseCountUpOptions) => {
  const reducedMotion = usePrefersReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!start) return;

    if (reducedMotion || typeof window === "undefined") {
      setValue(end);
      return;
    }

    const state = { value: 0 };
    let active = delay <= 0;

    const animation = tween(state)
      .wait(delay)
      .call(() => {
        active = true;
      })
      .to({ value: end }, duration, Ease.cubicOut)
      .onUpdate(() => {
        if (active) setValue(Math.round(state.value));
      })
      .onComplete(() => setValue(end))
      .play();

    return () => {
      animation.destroy();
    };
  }, [delay, duration, end, reducedMotion, start]);

  return value;
};
