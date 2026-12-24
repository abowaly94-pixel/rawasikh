import { useTranslation } from "react-i18next";
import { Columns2 } from "lucide-react";

import SectionHeading from "@/components/site/SectionHeading";
import Reveal from "@/components/site/Reveal";
import BeforeAfterSlider from "@/components/site/BeforeAfterSlider";
import { cn } from "@/lib/utils";

interface BeforeAfterShowcaseProps {
  className?: string;
}

/**
 * Full-width "before and after" section: heading and comparison slider of an
 * unformatted vs. formatted research paper.
 */
const BeforeAfterShowcase = ({ className }: BeforeAfterShowcaseProps) => {
  const { t } = useTranslation();

  return (
    <section
      className={cn("section-y relative overflow-hidden bg-muted/40", className)}
      aria-labelledby="before-after-title"
    >
      <div className="pattern-lattice pointer-events-none absolute inset-0 opacity-[0.035]" aria-hidden />
      <div className="shell relative">
        <Reveal>
          <span className="mx-auto flex w-fit items-center gap-2 rounded-full border border-gold/30 bg-gold-soft/70 px-4 py-1.5 text-xs font-bold text-gold-strong">
            <Columns2 className="h-3.5 w-3.5 text-gold" aria-hidden />
            {t("beforeAfter.badge")}
          </span>
        </Reveal>

        <div className="mx-auto max-w-2xl" id="before-after-title">
          <SectionHeading
            align="center"
            className="mt-2 mb-8"
            title={t("beforeAfter.title")}
            highlight={t("beforeAfter.titleHighlight")}
            description={t("beforeAfter.description")}
          />
        </div>

        <Reveal delay={90} variant="rise">
          <div className="mx-auto max-w-5xl">
            <BeforeAfterSlider />
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default BeforeAfterShowcase;
