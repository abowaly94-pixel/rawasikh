import { Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEO from "@/components/SEO";
import Reveal from "@/components/site/Reveal";
import SectionHeading from "@/components/site/SectionHeading";
import { Button } from "@/components/ui/button";
import { ShaderAnimation } from "@/components/ui/shader-animation";
import {
  ArrowLeft,
  ClipboardList,
  Gauge,
  ListChecks,
  Sparkles,
} from "lucide-react";
import { publicBanks } from "@/lib/level-assessment/banks";
import { assessmentMeta, fallbackAssessmentMeta } from "@/lib/level-assessment/catalog";

const TOTAL_QUESTIONS = 25;

const howItWorks = [
  {
    title: "اختر الاختبار",
    desc: "حدّد المهارة التي تريد قياس مستواك فيها من بين عشرة مجالات متخصصة.",
    icon: ListChecks,
  },
  {
    title: "أجب عن 25 سؤالًا",
    desc: "أسئلة متدرجة تغطي المحاور الأساسية للمهارة وتُحسب نتيجتها من 100.",
    icon: ClipboardList,
  },
  {
    title: "احصل على نتيجتك فورًا",
    desc: "تقييم واضح لنقاط القوة ومجالات التطوير مع توصيات بالتدريب المناسب.",
    icon: Gauge,
  },
];

const assessments = publicBanks.map((bank, index) => {
  const meta =
    assessmentMeta[bank.skill_code] ??
    fallbackAssessmentMeta(
      bank.skill_name,
      bank.subs.map((sub) => sub.name),
    );
  return {
    id: bank.skill_code,
    title: bank.skill_name,
    order: String(index + 1).padStart(2, "0"),
    ...meta,
  };
});

const LevelAssessmentPage = () => {
  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <SEO
        title="اختبارات تحديد المستوى"
        description="اختبارات تحديد المستوى في رواسخ: عشرة اختبارات متخصصة في التواصل والقيادة وإدارة الوقت والإبداع وغيرها، 25 سؤالًا لكل اختبار مع نتيجة فورية وتوصيات تدريبية."
        path="/level-assessment"
        keywords={[
          "اختبارات تحديد المستوى",
          "تقييم المستوى",
          "اختبار مهارات",
          "تطوير مهني",
          "رواسخ",
        ]}
      />
      <Header />

      <main>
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
          <div className="shell relative z-10 py-12 lg:py-16">
            <div className="mx-auto max-w-3xl text-center">
              <Reveal>
                <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-card/80 px-4 py-1.5 text-[12.5px] font-bold text-gold-strong shadow-xs backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  اعرف مستواك
                </span>
              </Reveal>
              <Reveal delay={70}>
                <h1 className="mt-4 text-balance text-3xl font-bold leading-[1.4] text-foreground md:text-5xl">
                  اختبارات <span className="text-primary">تحديد المستوى</span>
                </h1>
              </Reveal>
              <Reveal delay={130}>
                <div className="rule-gold mx-auto" aria-hidden />
                <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-8 text-foreground/70 md:text-lg">
                  عشرة اختبارات متخصصة تقيس مهاراتك في التواصل والقيادة والإنتاجية والإبداع… 25 سؤالًا
                  لكل اختبار، ونتيجة فورية بتوصيات تساعدك تختار مسارك التدريبي المناسب.
                </p>
              </Reveal>
              <Reveal delay={190}>
                <ul className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-[12.5px] font-semibold text-foreground/75">
                  <li className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 px-3.5 py-1.5 shadow-xs">
                    <ListChecks className="h-4 w-4 text-primary" aria-hidden />
                    10 اختبارات متخصصة
                  </li>
                  <li className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 px-3.5 py-1.5 shadow-xs">
                    <ClipboardList className="h-4 w-4 text-primary" aria-hidden />
                    25 سؤالًا لكل اختبار
                  </li>
                  <li className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 px-3.5 py-1.5 shadow-xs">
                    <Sparkles className="h-4 w-4 text-gold-strong" aria-hidden />
                    نتيجة فورية وتوصيات
                  </li>
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="section-y">
          <div className="shell">
            <SectionHeading
              title="اختر مهارتك"
              highlight="وابدأ التقييم"
              description="عشرة اختبارات قصيرة ومتخصصة تمنحك صورة أوضح عن مستواك الحالي وتوصيات عملية لخطوتك التالية."
              align="center"
              className="mb-10 md:mb-12"
            />

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {assessments.map((assessment, index) => {
                const Icon = assessment.icon;
                return (
                  <Reveal key={assessment.id} delay={Math.min(index, 5) * 60} className="h-full">
                    <Link
                      to={`/level-assessment/${assessment.id}`}
                      aria-label={`ابدأ اختبار ${assessment.title}`}
                      className="surface-card group relative flex h-full flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <div className="relative">
                        <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                          <img
                            src={assessment.image}
                            alt={assessment.imageAlt}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-center transition-transform duration-[1000ms] ease-out group-hover:scale-[1.05]"
                          />
                          <span
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background:
                                "linear-gradient(to top, hsl(var(--card) / 0.94) 0%, hsl(var(--card) / 0.22) 13%, transparent 32%), radial-gradient(80% 60% at 100% 0%, hsl(var(--gold) / 0.12) 0%, transparent 60%)",
                            }}
                            aria-hidden
                          />
                          <span
                            className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-gold/25"
                            aria-hidden
                          />
                        </div>
                        <span className="absolute bottom-0 start-5 flex h-12 w-12 translate-y-1/2 items-center justify-center rounded-2xl bg-card text-primary shadow-md ring-1 ring-gold/30 transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                          <Icon className="h-5 w-5" aria-hidden />
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col px-5 pb-5 pt-8 sm:px-6 sm:pb-6 sm:pt-9">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[11.5px] font-bold text-gold-strong">
                            {assessment.domain}
                          </span>
                          <span
                            className="font-display text-[12px] font-bold text-muted-foreground/60 nums"
                            aria-hidden
                          >
                            {assessment.order}
                          </span>
                        </div>

                        <h2 className="mt-1.5 text-[18px] font-bold leading-snug text-foreground transition-colors duration-300 group-hover:text-primary sm:text-[19px]">
                          {assessment.title}
                        </h2>
                        <p className="mt-2 text-[13.5px] leading-7 text-muted-foreground">
                          {assessment.tagline}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {assessment.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full bg-muted px-2.5 py-1 text-[11.5px] font-medium text-foreground/70"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>

                        <div className="mt-auto pt-5">
                          <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-4 text-[12px] font-semibold text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                              <ClipboardList className="h-4 w-4 text-primary/70" aria-hidden />
                              {TOTAL_QUESTIONS} سؤالًا
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Sparkles className="h-4 w-4 text-gold" aria-hidden />
                              نتيجة فورية
                            </span>
                          </div>
                          <span className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition-all duration-300 group-hover:bg-primary/90 group-hover:shadow-md">
                            ابدأ الاختبار
                            <ArrowLeft
                              className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1"
                              aria-hidden
                            />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section className="pb-16 lg:pb-20">
          <div className="shell">
            <Reveal>
              <div className="panel-ink p-6 sm:p-10 lg:p-12">
                <ShaderAnimation className="absolute inset-0" opacity={0.9} speed={0.55} />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(90deg, hsl(var(--ink) / 0.52) 0%, hsl(var(--ink) / 0.12) 46%, hsl(var(--ink) / 0.30) 100%), radial-gradient(70% 120% at 80% 45%, transparent 0%, hsl(var(--ink) / 0.5) 100%)",
                  }}
                  aria-hidden
                />
                <div
                  className="pattern-lattice-light pointer-events-none absolute inset-0 opacity-[0.06]"
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute -bottom-24 -start-16 h-64 w-64 rounded-full blur-3xl"
                  style={{ background: "hsl(var(--gold) / 0.16)" }}
                  aria-hidden
                />
                <div className="relative grid gap-8 lg:grid-cols-[1fr_1.45fr] lg:items-center lg:gap-10">
                  <div>
                    <p className="text-[12px] font-bold text-gold">ثلاث خطوات واضحة</p>
                    <h2 className="mt-2 text-2xl font-bold leading-[1.5] text-white sm:text-[28px]">
                      كيف يعمل اختبار تحديد المستوى؟
                    </h2>
                    <div className="divider-gold mt-4 h-px w-28" aria-hidden />
                    <p className="mt-4 max-w-sm text-sm leading-8 text-white/65">
                      بخطوات بسيطة تحصل على صورة أوضح لمستواك الحالي، وتوصيات تساعدك تختار المسار
                      التدريبي المناسب لك.
                    </p>
                    <Button asChild size="lg" variant="secondary" className="mt-6 gap-2 rounded-xl px-6">
                      <Link to="/courses">
                        تصفّح الدورات التدريبية
                        <ArrowLeft className="h-4 w-4" aria-hidden />
                      </Link>
                    </Button>
                  </div>

                  <ol className="grid gap-4 sm:grid-cols-3">
                    {howItWorks.map((step, index) => {
                      const StepIcon = step.icon;
                      return (
                        <li
                          key={step.title}
                          className="rounded-2xl border border-white/10 bg-white/[0.05] p-5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15 text-gold ring-1 ring-gold/30">
                              <StepIcon className="h-5 w-5" aria-hidden />
                            </span>
                            <span className="font-display text-[12px] font-bold text-white/35 nums">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                          </div>
                          <h3 className="mt-4 text-[15px] font-bold text-white">{step.title}</h3>
                          <p className="mt-1.5 text-[12.5px] leading-6 text-white/60">{step.desc}</p>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default LevelAssessmentPage;
