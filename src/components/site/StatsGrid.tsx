import { cn } from "@/lib/utils";
import CountUp from "@/components/site/CountUp";
import Reveal from "@/components/site/Reveal";

export interface StatItem {
  value: number;
  label: string;
  suffix?: string;
  image?: string;
  imageAlt?: string;
}

interface StatsGridProps {
  stats: StatItem[];
  loading?: boolean;
  className?: string;
  /**
   * "editorial" keeps the classic hairline-divided board (used on inner pages).
   * "overlay" renders image-forward tiles with the metric set over the photo,
   * which is more compact and balanced beside a short heading.
   */
  variant?: "editorial" | "overlay";
}

/**
 * Editorial stat grid: expressive imagery with numbers and hairlines.
 * Colors come from theme-flipping tokens so dark mode stays readable.
 */
const StatsGrid = ({
  stats,
  loading = false,
  className,
  variant = "editorial",
}: StatsGridProps) => {
  if (variant === "overlay") {
    return (
      <div
        className={cn("grid grid-cols-2 gap-4 sm:gap-5", className)}
        aria-busy={loading}
      >
        {stats.map((stat, index) => {
          const hasImage = Boolean(stat.image);
          return (
            <Reveal key={stat.label} delay={Math.min(index, 3) * 70}>
              <article
                className={cn(
                  "group relative aspect-square overflow-hidden rounded-2xl border border-border shadow-xs transition-shadow duration-500 hover:shadow-lg sm:aspect-[4/3] sm:rounded-[22px]",
                  hasImage ? "bg-ink" : "bg-card",
                )}
              >
                {hasImage ? (
                  <>
                    <img
                      src={stat.image}
                      alt={stat.imageAlt ?? ""}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/40 to-ink/5"
                      aria-hidden
                    />
                  </>
                ) : (
                  <div
                    className="absolute inset-0 bg-gradient-to-br from-brand-soft via-card to-muted"
                    aria-hidden
                  />
                )}

                <span
                  className={cn(
                    "absolute start-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.16em] nums backdrop-blur-sm",
                    hasImage
                      ? "border border-white/15 bg-ink/30 text-white/90"
                      : "border border-border bg-card/70 text-muted-foreground",
                  )}
                  aria-hidden
                >
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5">
                  <div
                    className={cn(
                      "flex items-baseline gap-0.5 font-display text-[28px] font-bold leading-none tracking-tight sm:text-[42px]",
                      hasImage ? "text-white" : "text-foreground",
                    )}
                  >
                    {loading ? (
                      <span
                        className={cn(
                          "inline-block h-[28px] w-14 animate-pulse rounded sm:h-[42px] sm:w-16",
                          hasImage ? "bg-white/25" : "bg-border",
                        )}
                      />
                    ) : (
                      <CountUp
                        value={stat.value}
                        suffix={stat.suffix}
                        delay={Math.min(index, 3) * 90}
                      />
                    )}
                  </div>
                  <p
                    className={cn(
                      "mt-1.5 max-w-[15rem] text-[12px] leading-5 sm:mt-2 sm:text-[13px] sm:leading-6",
                      hasImage ? "text-white/80" : "text-muted-foreground",
                    )}
                  >
                    {stat.label}
                  </p>
                  <span
                    className={cn(
                      "mt-2 block h-[2px] w-7 rounded-full sm:mt-3",
                      hasImage ? "bg-gold" : "bg-primary/40",
                    )}
                    aria-hidden
                  />
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card sm:rounded-3xl",
        className,
      )}
      aria-busy={loading}
    >
      {stats.map((stat, index) => (
        <Reveal
          key={stat.label}
          delay={Math.min(index, 3) * 70}
          className={cn(
            "group relative",
            // Hairline dividers drawn with borders, not gaps, so they stay crisp.
            index % 2 === 1 && "border-s border-border",
            index >= 2 && "border-t border-border",
          )}
        >
          {stat.image && (
            <div className="relative aspect-[3/2] overflow-hidden">
              <img
                src={stat.image}
                alt={stat.imageAlt ?? ""}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-black/15"
                aria-hidden
              />
              <span
                className="absolute start-3 top-3 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-semibold tracking-[0.18em] text-white/90 backdrop-blur-sm"
                aria-hidden
              >
                {String(index + 1).padStart(2, "0")}
              </span>
            </div>
          )}

          <div className="p-5 sm:p-6">
            {!stat.image && (
              <span
                className="block text-[10px] font-semibold tracking-[0.18em] text-muted-foreground/60"
                aria-hidden
              >
                {String(index + 1).padStart(2, "0")}
              </span>
            )}

            <div
              className={cn(
                "flex items-baseline gap-0.5 font-display text-[34px] font-bold leading-none tracking-tight text-foreground sm:text-[40px]",
                stat.image ? "mt-0" : "mt-3",
              )}
            >
              {loading ? (
                <span className="inline-block h-[34px] w-16 animate-pulse rounded bg-border sm:h-[40px]" />
              ) : (
                <CountUp value={stat.value} suffix={stat.suffix} />
              )}
            </div>

            <p className="mt-3 max-w-[15rem] text-[12px] leading-6 text-muted-foreground sm:text-[12.5px]">
              {stat.label}
            </p>
          </div>
        </Reveal>
      ))}
    </div>
  );
};

export default StatsGrid;
