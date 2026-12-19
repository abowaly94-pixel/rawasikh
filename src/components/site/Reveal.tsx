import { cn } from "@/lib/utils";
import { useInView } from "@/hooks/useInView";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

interface RevealProps {
  children: React.ReactNode;
  /** Stagger in milliseconds. */
  delay?: number;
  /**
   * Motion flavour:
   * - "up"    — the default editorial rise.
   * - "fade"  — opacity only.
   * - "scale" — subtle grow into place.
   * - "rise"  — a taller, softer rise for hero-scale blocks.
   * - "pop"   — a confident pop for badges and small chips.
   * - "left" / "right" — directional entrances for split layouts.
   */
  variant?: "up" | "fade" | "scale" | "rise" | "pop" | "left" | "right";
  className?: string;
}

/**
 * Reveals content once it scrolls into view. The IntersectionObserver lives in
 * a shared hook so every section uses the same small, consistent motion.
 *
 * The entrance itself is a CSS animation rather than a per-frame JavaScript
 * tween. Simple opacity/translate/scale entrances can then stay on the browser
 * compositor, so they keep moving smoothly while the main thread is busy with
 * route chunks, translations, fonts or image decoding. The tween engine is
 * still used for the homepage's multi-part hero choreography, counters and
 * rings, where a shared timeline is genuinely useful.
 *
 * Reduced-motion visitors see the final state immediately. Content is only
 * hidden after `html.reveal-ready` is set by main.tsx, so a CSS-only render or
 * a failed module bundle never leaves the page blank.
 */
const Reveal = ({ children, delay = 0, variant = "up", className }: RevealProps) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  const reducedMotion = usePrefersReducedMotion();
  const shown = reducedMotion || inView;

  return (
    <div
      ref={ref}
      className={cn("reveal", className)}
      data-reveal={shown ? "in" : "out"}
      data-variant={variant}
      style={delay && !reducedMotion ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
};

export default Reveal;
