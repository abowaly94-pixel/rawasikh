import { useTranslation } from "react-i18next";
import { Quote, Star } from "lucide-react";

import { Marquee } from "@/components/ui/3d-testimonails";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  3D testimonials marquee                                                   */
/* -------------------------------------------------------------------------- */

type Testimonial = {
  name: string;
  role: string;
  text: string;
  rating: number;
};

/** Editorial ratings shown beside each testimonial (5 = filled star). */
const ratings = [5, 5, 5, 5, 4, 5];

/** Stagger the columns so they never travel in lockstep. */
const columnDurations = [
  "[--duration:44s]",
  "[--duration:52s]",
  "[--duration:48s]",
];

function TestimonialCard({ name, role, text, rating }: Testimonial) {
  return (
    <Card className="w-full border-border/80 bg-card shadow-[var(--shadow-xs)]">
      <CardContent className="flex flex-col gap-3 p-5">
        <Quote className="h-6 w-6 shrink-0 text-gold/45" aria-hidden />

        <blockquote className="text-[13.5px] leading-7 text-foreground/80">
          {text}
        </blockquote>

        <div
          className="flex items-center gap-1"
          role="img"
          aria-label={`${rating} / 5`}
        >
          {Array.from({ length: 5 }).map((_, starIndex) => (
            <Star
              key={starIndex}
              className={cn(
                "h-3.5 w-3.5",
                starIndex < rating ? "fill-gold text-gold" : "text-border",
              )}
              aria-hidden
            />
          ))}
        </div>

        <div className="mt-auto flex items-center gap-2.5 border-t border-border pt-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-brand-soft font-display text-sm font-bold text-primary">
              {name.trim().charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-foreground">
              {name}
            </p>
            <p className="truncate text-[11.5px] text-muted-foreground">
              {role}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const TestimonialsMarquee = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === "rtl";

  const items =
    (t("testimonials.items", { returnObjects: true }) as Array<{
      name: string;
      role: string;
      text: string;
    }>) || [];

  const testimonials: Testimonial[] = items.map((item, index) => ({
    ...item,
    rating: ratings[index] ?? 5,
  }));

  if (testimonials.length === 0) return null;

  // Every column shows the full set, starting at a different testimonial so
  // the columns feel independent while still looping seamlessly.
  const offsets = [0, 2, 4].map((offset) => offset % testimonials.length);
  const columns = offsets.map((offset) => [
    ...testimonials.slice(offset),
    ...testimonials.slice(0, offset),
  ]);

  return (
    <div
      className="testimonials-stage relative mx-auto h-[470px] w-full max-w-[1040px] overflow-hidden [perspective:1400px] sm:h-[520px] lg:h-[560px]"
      aria-label={t("testimonials.badge")}
    >
      <div
        className="flex h-full w-full items-center justify-center gap-4 sm:gap-5"
        style={{
          transform: isRtl
            ? "translateZ(-60px) rotateX(7deg) rotateY(11deg) rotateZ(-5deg)"
            : "translateZ(-60px) rotateX(7deg) rotateY(-11deg) rotateZ(5deg)",
        }}
      >
        {columns.map((column, columnIndex) => (
          <Marquee
            key={columnIndex}
            vertical
            reverse={columnIndex % 2 === 1}
            pauseOnHover
            repeat={2}
            ariaLabel={t("testimonials.badge")}
            className={cn(
              "h-full w-[200px] shrink-0 px-1 sm:w-[250px] lg:w-[290px]",
              columnIndex === 2 && "hidden md:flex",
              columnDurations[columnIndex],
            )}
          >
            {column.map((testimonial) => (
              <TestimonialCard
                key={`${columnIndex}-${testimonial.name}`}
                {...testimonial}
              />
            ))}
          </Marquee>
        ))}
      </div>
    </div>
  );
};

export default TestimonialsMarquee;
