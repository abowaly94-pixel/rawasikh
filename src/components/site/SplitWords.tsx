import { cn } from "@/lib/utils";
import { useInView } from "@/hooks/useInView";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

interface SplitWordsProps {
  /** The headline text. Split on whitespace. */
  text: string;
  /** Element tag to render. Defaults to a span so it can sit inside a heading. */
  as?: "span" | "h1" | "h2" | "h3" | "p";
  className?: string;
  /** Milliseconds between the start of each word. */
  stagger?: number;
  /** Milliseconds to wait before the first word starts (chains multiple runs). */
  delay?: number;
  /** Start the cascade when the element scrolls into view instead of on mount. */
  onView?: boolean;
}

/**
 * Reference-inspired typographic reveal: a headline rises in word by word, each
 * word easing up with a soft fade so the line reads as a crafted entrance
 * rather than a plain fade.
 *
 * Words are never masked or clipped: the previous overflow-hidden rise sliced
 * Arabic letters and dots while the heading scrolled into view. The cascade is
 * a CSS animation with one delay per word, keeping every word on the compositor
 * instead of asking JavaScript to write a transform for each word on every
 * frame.
 *
 * Accessibility and no-JS safety:
 * - The full sentence stays in the DOM as real text (one span per word), so
 *   screen readers and crawlers read it normally.
 * - Words are visible by default; they are only hidden after `reveal-ready`
 *   confirms JavaScript is active and the cascade is waiting for the viewport.
 * - Reduced-motion visitors see the final state immediately.
 */
const SplitWords = ({
  text,
  as: Tag = "span",
  className,
  stagger = 70,
  delay = 0,
  onView = false,
}: SplitWordsProps) => {
  const reducedMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView<HTMLElement>({ threshold: 0.2 });

  const words = text.split(/\s+/).filter(Boolean);
  const play = !onView || reducedMotion || inView;

  return (
    <Tag
      ref={onView ? (ref as React.Ref<HTMLHeadingElement>) : undefined}
      className={cn("split-words", play && "split-words--play", className)}
      data-play={play ? "true" : "false"}
      style={{
        ["--word-stagger" as string]: `${stagger}ms`,
        ["--word-delay" as string]: `${delay}ms`,
      }}
    >
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className="split-words__word">
          <span style={{ ["--i" as string]: index }}>{word}</span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
};

export default SplitWords;
