import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEO from "@/components/SEO";
import Reveal from "@/components/site/Reveal";
import CtaBand from "@/components/site/CtaBand";
import SectionHeading from "@/components/site/SectionHeading";
import { Briefcase } from "lucide-react";
import { portfolioFallbackImage } from "@/lib/portfolioImages";
import portfolioFallbackLibrary from "@/assets/blog-fallback-library.jpg";
import { Skeleton } from "@/components/ui/skeleton";

const PortfolioPage = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === "rtl";

  const { data: items, isLoading } = useQuery({
    queryKey: ["portfolio-page"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("portfolio")
        .select("*")
        .eq("is_active", true)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background" dir={isRtl ? "rtl" : "ltr"}>
      <SEO
        title="أعمالنا — معرض المشروعات"
        description="معرض أعمال رواسخ: مشروعات ومبادرات في التعليم والتدريب والخدمات الأكاديمية والترجمة."
        path="/portfolio"
        keywords={["أعمال رواسخ", "مشروعات", "معرض أعمال", "دراسات حالة"]}
      />
      <Header />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/70 bg-paper">
          <div
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(80% 90% at 90% 0%, hsl(var(--primary) / 0.10) 0%, transparent 60%), radial-gradient(60% 70% at 0% 100%, hsl(var(--gold) / 0.12) 0%, transparent 65%)",
            }}
            aria-hidden
          />
          <div className="pattern-lattice pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden />
          <div className="shell relative z-10 py-10 lg:py-14">
            <div className="mx-auto max-w-3xl text-center">
              <Reveal>
                <h1 className="text-balance text-3xl font-bold leading-[1.45] text-foreground md:text-5xl">
                  {t("portfolioSection.title")}{" "}
                  <span className="text-gradient-brand">{t("portfolioSection.titleHighlight")}</span>
                </h1>
              </Reveal>
              <Reveal delay={90}>
                <div className="rule-gold mx-auto" aria-hidden />
                <p className="mx-auto mt-5 max-w-2xl text-base font-medium leading-8 text-foreground/70 md:text-lg">
                  {t("portfolioSection.description")}
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Portfolio Grid */}
        <section className="section-y bg-background">
          <div className="shell">
            {isLoading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="h-[360px] rounded-2xl" />
                ))}
              </div>
            ) : !items || items.length === 0 ? (
              <SectionHeading
                align="center"
                title={t("portfolioSection.title")}
                highlight={t("portfolioSection.titleHighlight")}
                description={t("portfolioSection.empty")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item, index) => {
                  const image = item.image_url || portfolioFallbackImage(item.title) || portfolioFallbackLibrary;
                  return (
                    <Reveal key={item.id} delay={Math.min(index, 4) * 60} className="h-full">
                      <article className="surface-card group flex h-full flex-col overflow-hidden" data-cursor="link">
                        <div className="relative aspect-[16/10] overflow-hidden">
                          {image ? (
                            <>
                              <img
                                src={image}
                                alt={item.title}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                              />
                              <div
                                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-black/15"
                                aria-hidden
                              />
                            </>
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-brand-soft">
                              <Briefcase className="h-10 w-10 text-primary/35" aria-hidden />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col p-6">
                          <h3 className="text-[15.5px] font-bold leading-7 text-foreground">
                            {item.title}
                          </h3>
                          {item.client && (
                            <p className="mt-1 text-[12px] font-semibold text-gold">{item.client}</p>
                          )}
                          {item.description && (
                            <p className="mt-3 flex-1 text-[13px] leading-7 text-muted-foreground">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <CtaBand />
      </main>

      <Footer />
    </div>
  );
};

export default PortfolioPage;
