import { lazy, Suspense, useMemo } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  ClipboardCheck,
  Code2,
  FileText,
  GraduationCap,
  Languages,
  PlayCircle,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CourseTranslation from "@/components/course/CourseTranslation";
import Reveal from "@/components/site/Reveal";
import SectionHeading from "@/components/site/SectionHeading";
import ServiceShowcase from "@/components/site/ServiceShowcase";
import CourseCard from "@/components/site/CourseCard";
import SmartImage from "@/components/site/SmartImage";
import ImpactSection from "@/components/site/ImpactSection";
import SEO from "@/components/SEO";

// Below-the-fold sections are split out of the homepage's critical bundle so
// the hero can paint and become interactive before their code arrives.
const NewsUpdatesSection = lazy(() => import("@/components/NewsUpdatesSection"));
const PortfolioSection = lazy(() => import("@/components/PortfolioSection"));
const LearningExperience = lazy(() => import("@/components/site/LearningExperience"));
const CtaBand = lazy(() => import("@/components/site/CtaBand"));
const VideoPreview = lazy(() => import("@/components/site/VideoPreview"));
const TestimonialsMarquee = lazy(() => import("@/components/site/TestimonialsMarquee"));
import { Button } from "@/components/ui/button";
import { OrbitHero } from "@/components/ui/orbit-cards-hero";
import { Skeleton } from "@/components/ui/skeleton";
import { resolvePrice, formatPrice, perLevelLabel, type PricesMap } from "@/lib/coursePrice";
import { getLocalizedCourseDescription, getLocalizedCourseTitle } from "@/lib/courseTranslations";
import heroScholar from "@/assets/hero-scholar.jpg";
import serviceTraining from "@/assets/services/service-training.jpg";
import serviceEducation from "@/assets/services/service-education.jpg";
import serviceAcademic from "@/assets/services/service-academic.jpg";
import serviceTranslation from "@/assets/services/service-translation.jpg";
import serviceDigitalSolutions from "@/assets/services/service-digital-solutions.jpg";
import assessmentLevel from "@/assets/assessment/assessment-level.jpg";
import assessmentResults from "@/assets/assessment/assessment-results.jpg";
import assessmentRecommendation from "@/assets/assessment/assessment-recommendation.jpg";
import blogFallbackImage from "@/assets/blog-fallback-library.jpg";
import blogWaqfImage from "@/assets/blog-waqf.jpg";
import blogArabicIdentityImage from "@/assets/blog-arabic-identity-clean.jpg";
import { getBlogImageFallback, getBlogImageUrl } from "@/lib/blogImageFallbacks";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Latest articles                                                           */
/* -------------------------------------------------------------------------- */

type BlogCardData = {
  id: string;
  title: string;
  excerpt: string;
  category?: string;
  readTime?: string;
  image: string;
  fallbackImage?: string;
  href: string;
};

// Editorial seeds shown when no published articles are available.
const SEED_BLOG_CARDS: BlogCardData[] = [
  {
    id: "arabic-teaching",
    title: "5 استراتيجيات فعّالة لتعليم اللغة العربية للناطقين بغيرها",
    excerpt:
      "تعرّف على أحدث الأساليب والاستراتيجيات المستخدمة في تعليم اللغة العربية كلغة ثانية.",
    category: "التعليم",
    readTime: "5",
    image: blogArabicIdentityImage,
    href: "/blog",
  },
  {
    id: "digital-transformation",
    title: "أهمية التحول الرقمي في المؤسسات التعليمية",
    excerpt: "كيف يمكن للتحول الرقمي أن يُحدث نقلة نوعية في جودة التعليم؟",
    category: "التدريب",
    readTime: "7",
    image: blogFallbackImage,
    href: "/blog",
  },
  {
    id: "thesis-guide",
    title: "دليلك الشامل لكتابة رسالة ماجستير متميزة",
    excerpt:
      "نقدّم لك خطوات عملية ونصائح من خبراء أكاديميين لمساعدتك في إعداد رسالة قوية.",
    category: "الخدمات الأكاديمية",
    readTime: "10",
    image: blogWaqfImage,
    href: "/blog",
  },
];

const BlogCard = ({
  title,
  excerpt,
  category,
  readTime,
  image,
  fallbackImage,
  href,
}: Omit<BlogCardData, "id">) => {
  const { t } = useTranslation();

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.045] transition-colors duration-300 hover:border-gold/30 hover:bg-white/[0.07]">
      <Link
        to={href}
        className="flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/70"
      >
        <div className="relative aspect-[16/9] overflow-hidden bg-white/[0.05]">
          {fallbackImage ? (
            <SmartImage
              src={image}
              fallbackSrc={fallbackImage}
              alt={title}
              width={480}
              height={270}
              widths={[320, 480, 640, 800]}
              sizes="(min-width: 1024px) 31vw, (min-width: 768px) 46vw, 92vw"
              quality={74}
              referrerPolicy="no-referrer"
              className="transition-transform duration-700 group-hover:scale-[1.04]"
            />
          ) : (
            <img
              src={image}
              alt={title}
              width={480}
              height={270}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
          )}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {category && (
              <span className="rounded-full border border-gold/25 bg-gold/10 px-2.5 py-0.5 text-[11px] font-bold text-gold">
                {category}
              </span>
            )}
            {readTime && (
              <span className="text-[11.5px] text-white/50 nums">
                {readTime} {t("blogSection.readTime")}
              </span>
            )}
          </div>
          <h3 className="line-clamp-2 text-[15px] font-bold leading-7 text-white">{title}</h3>
          {excerpt && (
            <p className="mt-2 line-clamp-3 text-[13px] leading-7 text-white/60">{excerpt}</p>
          )}
        </div>
      </Link>
    </article>
  );
};

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const Index = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === "rtl";
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const { data: homeVideoSetting } = useQuery({
    queryKey: ["site_setting_home_video"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("setting_value")
        .eq("setting_key", "home_video_url")
        .maybeSingle();
      return data?.setting_value || null;
    },
  });
  const homeVideoUrl = homeVideoSetting || "https://www.youtube.com/embed/FrAx3-Sgqho";

  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ["featured_courses"],
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select(
          "id, title, description, updated_at, prices, price, price_label, has_levels, thumbnail_url",
        )
        .eq("is_published", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true })
        .limit(8);
      if (error) throw error;
      return data;
    },
  });

  const { data: blogPosts, isLoading: blogLoading } = useQuery({
    queryKey: ["blog_posts_homepage"],
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("id, title, excerpt, category, read_time, image_url")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });

  // When the backend has no published articles (or the request fails), keep
  // the section alive with editorial seed cards.
  const blogCards = useMemo<BlogCardData[]>(() => {
    if (!blogPosts || blogPosts.length === 0) return SEED_BLOG_CARDS;
    return blogPosts.map((post) => ({
      id: post.id,
      title: post.title,
      excerpt: post.excerpt || "",
      category: post.category || undefined,
      readTime: post.read_time ? String(post.read_time) : undefined,
      image: getBlogImageUrl(post),
      fallbackImage: getBlogImageFallback(post),
      href: `/blog/${post.id}`,
    }));
  }, [blogPosts]);

  const services = [
    {
      icon: Briefcase,
      image: serviceTraining,
      title: t("services.training"),
      description: t("services.trainingDesc"),
      tags: t("services.trainingTags", { returnObjects: true }) as string[],
      href: "/services#training",
    },
    {
      icon: GraduationCap,
      image: serviceEducation,
      title: t("services.education"),
      description: t("services.educationDesc"),
      tags: t("services.educationTags", { returnObjects: true }) as string[],
      href: "/services#education",
    },
    {
      icon: FileText,
      image: serviceAcademic,
      title: t("services.academic"),
      description: t("services.academicDesc"),
      tags: t("services.academicTags", { returnObjects: true }) as string[],
      href: "/academic-services",
    },
    {
      icon: Languages,
      image: serviceTranslation,
      title: t("services.translation"),
      description: t("services.translationDesc"),
      tags: t("services.translationTags", { returnObjects: true }) as string[],
      href: "/services#translation",
    },
    {
      icon: Code2,
      image: serviceDigitalSolutions,
      title: t("services.digitalSolutions"),
      description: t("services.digitalSolutionsDesc"),
      tags: t("services.digitalSolutionsTags", { returnObjects: true }) as string[],
      href: "/digital-solutions",
      featuredWide: true,
    },
  ];

  const assessmentCards = [
    { icon: ClipboardCheck, image: assessmentLevel, title: t("levelAssessment.card1Title"), description: t("levelAssessment.card1Desc") },
    { icon: PlayCircle, image: assessmentResults, title: t("levelAssessment.card2Title"), description: t("levelAssessment.card2Desc") },
    { icon: GraduationCap, image: assessmentRecommendation, title: t("levelAssessment.card3Title"), description: t("levelAssessment.card3Desc") },
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="رواسخ للخدمات التعليمية وتنمية المهارات"
        description="منصة رواسخ التعليمية: كورسات تدريبية معتمدة، خدمات أكاديمية وترجمة، وتقييم مستوى مجاني — مع شهادات إتمام ودعم فني."
        path="/"
        keywords={[
          "كورسات أونلاين",
          "دورات تدريبية",
          "خدمات أكاديمية",
          "تعلم عن بعد",
          "رواسخ",
          "تقييم مستوى",
        ]}
      />
      <Helmet>
        {/* The hero portrait is the LCP element on the homepage. */}
        <link rel="preload" as="image" href={heroScholar} {...({ fetchpriority: "high" } as Record<string, string>)} />
      </Helmet>
      <Header />

      <main>
        {/* ================= HERO ================= */}
        <OrbitHero
          brand={t("hero.title1")}
          titleLine1={t("hero.title1")}
          titleLine2={`${t("hero.title2")} ${t("hero.title3")}`}
          subtitle={t("hero.description")}
          primaryCta={t("hero.browseCourses")}
          secondaryCta={t("newsSection.watch")}
          primaryHref="/courses"
          secondaryHref="#home-video"
        />

        {/* ================= SERVICE SHOWCASE ================= */}
        <ServiceShowcase />

        {/* ================= IMPACT ================= */}
        <ImpactSection />

        {/* ================= FEATURED COURSES ================= */}
        <section className="section-y bg-paper">
          <div className="shell">
            <SectionHeading
              title={t("coursesSection.title")}
              highlight={t("coursesSection.titleHighlight")}
              description={t("coursesSection.description")}
              action={
                <Button asChild variant="outline" className="gap-2 rounded-xl">
                  <Link to="/courses">
                    {t("coursesSection.viewAll")}
                    <ArrowIcon className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              }
            />

            <div className="mt-8">
              {coursesLoading ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {[1, 2, 3, 4].map((item) => (
                    <div key={item} className="overflow-hidden rounded-2xl border border-border bg-card">
                      <Skeleton className="aspect-video w-full" />
                      <div className="space-y-3 p-5">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-9 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : courses && courses.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {courses.map((course, index) => {
                    const legacyTitle = getLocalizedCourseTitle(course, i18n.language, t);
                    const legacyDescription = getLocalizedCourseDescription(course, i18n.language, t);
                    const hasLegacyOverride = legacyTitle !== course.title;
                    const resolved = resolvePrice(
                      (course.prices ?? null) as PricesMap | null,
                      course.price,
                      i18n.language,
                      course.price_label,
                    );
                    const isFree = !resolved.label && (!resolved.amount || resolved.amount === 0);
                    const priceText = course.has_levels
                      ? perLevelLabel(i18n.language)
                      : formatPrice(resolved, i18n.language);

                    return (
                      <CourseTranslation
                        key={course.id}
                        id={course.id}
                        title={course.title}
                        description={course.description}
                        updatedAt={course.updated_at}
                      >
                        {(autoTitle, autoDescription) => {
                          const courseTitle = hasLegacyOverride ? legacyTitle : autoTitle;
                          const courseDescription = hasLegacyOverride
                            ? legacyDescription
                            : autoDescription;
                          return (
                            <Reveal delay={Math.min(index, 5) * 60} className="h-full">
                              <CourseCard
                                href={`/courses/${course.id}`}
                                title={courseTitle}
                                description={courseDescription}
                                image={course.thumbnail_url}
                                isFree={isFree}
                                priceText={priceText}
                                freeLabel={t("coursesSection.free")}
                                detailsLabel={t("coursesPage.viewDetails")}
                                isRtl={isRtl}
                              />
                            </Reveal>
                          );
                        }}
                      </CourseTranslation>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border py-14 text-center">
                  <BookOpen className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" aria-hidden />
                  <p className="text-muted-foreground">{t("coursesSection.comingSoon")}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ================= LEARNING EXPERIENCE ================= */}
        <Suspense fallback={null}>
          <LearningExperience />
        </Suspense>

        {/* ================= SERVICES ================= */}
        <section id="services" className="section-y bg-background scroll-mt-24">
          <div className="shell">
            <SectionHeading
              title={t("services.title")}
              highlight={t("services.titleHighlight")}
              action={
                <Button asChild variant="outline" className="gap-2 rounded-xl">
                  <Link to="/services">
                    {t("services.details")}
                    <ArrowIcon className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              }
            />

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {services.map((service, index) => (
                <Reveal
                  key={service.title}
                  delay={Math.min(index, 4) * 70}
                  className={cn("h-full", service.featuredWide && "sm:col-span-2")}
                >
                  <article
                    className={cn(
                      "surface-card group flex h-full flex-col overflow-hidden",
                      service.featuredWide && "lg:grid lg:grid-cols-[1.08fr_1fr] lg:items-stretch",
                    )}
                  >
                    <div
                      className={cn(
                        "relative aspect-[16/10] overflow-hidden bg-muted",
                        service.featuredWide && "lg:aspect-auto lg:min-h-[300px]",
                      )}
                    >
                      <img
                        src={service.image}
                        alt={service.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-center contrast-[1.04] saturate-[0.94] transition-transform duration-[900ms] ease-out group-hover:scale-[1.05]"
                      />
                      {/* graded so all service photographs read as one cohesive set */}
                      <span
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(to top, hsl(var(--ink) / 0.38) 0%, hsl(var(--ink) / 0.08) 18%, transparent 42%), radial-gradient(80% 60% at 100% 0%, hsl(var(--gold) / 0.14) 0%, transparent 60%)",
                        }}
                        aria-hidden
                      />
                      <span
                        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-gold/20"
                        aria-hidden
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-6 pt-5 lg:p-7">
                      <div>
                        <div className="flex items-start justify-between gap-4">
                          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                            <service.icon className="h-6 w-6" aria-hidden />
                          </span>
                          <span className="font-display text-[13px] font-bold text-border nums">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <h3 className="mt-5 text-[17px] font-bold text-foreground lg:text-[18.5px]">
                          <Link to={service.href} className="transition-colors hover:text-primary">
                            {service.title}
                          </Link>
                        </h3>
                        <p className="mt-2 text-[13.5px] leading-8 text-muted-foreground">
                          {service.description}
                        </p>
                      </div>
                      <div className="mt-5">
                        <div className="flex flex-wrap gap-2">
                          {Array.isArray(service.tags) &&
                            service.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-muted px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground"
                              >
                                {tag}
                              </span>
                            ))}
                        </div>
                        <Link
                          to={service.href}
                          className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-primary transition-colors hover:text-primary/80"
                        >
                          {t("services.exploreService")}
                          <ArrowIcon className="h-3.5 w-3.5" aria-hidden />
                        </Link>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ================= LEVEL ASSESSMENT ================= */}
        <section className="section-y relative overflow-hidden border-y border-border/70 bg-secondary/40">
          <div className="pattern-lattice pointer-events-none absolute inset-0 opacity-[0.06]" aria-hidden />
          <div className="shell relative">
            <SectionHeading
              title={t("levelAssessment.title")}
              description={t("levelAssessment.description")}
              align="center"
            />

            <div className="mx-auto mt-8 grid max-w-5xl gap-5 md:grid-cols-3">
              {assessmentCards.map((card, index) => (
                <Reveal key={card.title} delay={Math.min(index, 2) * 80} className="h-full">
                  <div className="surface-card group h-full overflow-hidden text-center">
                    <div className="relative aspect-[3/2] overflow-hidden">
                      <img
                        src={card.image}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                      />
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-black/15"
                        aria-hidden
                      />
                    </div>
                    <div className="p-6 pt-0">
                      <span className="relative z-10 mx-auto -mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-soft text-gold ring-4 ring-card">
                        <card.icon className="h-6 w-6" aria-hidden />
                      </span>
                      <h3 className="mt-4 text-[15.5px] font-bold text-foreground">{card.title}</h3>
                      <p className="mt-2 text-[13px] leading-7 text-muted-foreground">
                        {card.description}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={200}>
              <div className="mt-9 text-center">
                <Button asChild size="lg" className="gap-2 rounded-xl px-7">
                  <Link to="/level-assessment">
                    {t("levelAssessment.cta")}
                    <ArrowIcon className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ================= ABOUT + VIDEO ================= */}
        <section id="home-video" className="section-y scroll-mt-24 bg-background">
          <div className="shell grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <Reveal>
              <div className="relative">
                <div
                  className="absolute -inset-3 rounded-[30px] opacity-60 blur-2xl"
                  style={{ background: "hsl(var(--gold) / 0.18)" }}
                  aria-hidden
                />
                <div className="relative overflow-hidden rounded-3xl border border-border bg-ink shadow-lg">
                  <Suspense fallback={<div className="aspect-video w-full bg-ink" />}>
                    <VideoPreview
                      url={homeVideoUrl}
                      title="Rawasikh Introduction"
                      watchLabel={t("newsSection.watch")}
                    />
                  </Suspense>
                </div>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div>
                <h2 className="text-[26px] font-bold leading-[1.45] text-foreground sm:text-[32px]">
                  {t("aboutSection.title")}
                  <span className="text-gradient-brand">{t("aboutSection.titleHighlight")}</span>
                </h2>
                <div className="rule-gold" aria-hidden />
                <h3 className="mt-5 text-[17px] font-bold text-foreground">
                  {t("aboutSection.heading")}
                </h3>
                <p className="mt-3 text-[14px] leading-8 text-muted-foreground">
                  {t("aboutSection.paragraph1")}
                </p>
                <p className="mt-3 text-[14px] leading-8 text-muted-foreground">
                  {t("aboutSection.paragraph2")}
                </p>
                <Button asChild className="mt-6 gap-2 rounded-xl">
                  <Link to="/about">
                    {t("aboutSection.learnMore")}
                    <ArrowIcon className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ================= NEWS + ARTICLES ================= */}
        <Suspense fallback={null}>
          <NewsUpdatesSection />
        </Suspense>

        {/* ================= BLOG ================= */}
        <section
          className="relative overflow-hidden text-white"
          style={{
            background:
              "radial-gradient(120% 140% at 50% 0%, hsl(var(--brand-deep)) 0%, hsl(var(--ink)) 60%, hsl(var(--ink)) 100%)",
          }}
        >
          <div className="pattern-lattice-light pointer-events-none absolute inset-0 opacity-[0.05]" aria-hidden />
          <div
            className="pointer-events-none absolute -top-20 start-1/2 h-72 w-72 -translate-x-1/2 rounded-full blur-3xl"
            style={{ background: "hsl(var(--gold) / 0.16)" }}
            aria-hidden
          />

          <div className="shell relative z-10 pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pt-20">
            <SectionHeading
              tone="dark"
              title={t("blogSection.title")}
              highlight={t("blogSection.titleHighlight")}
              description={t("blogSection.description")}
              action={
                <Button asChild variant="secondary" className="gap-2 rounded-xl">
                  <Link to="/blog">
                    {t("nav.blog")}
                    <ArrowIcon className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              }
            />
            <div className="mt-10">
              {blogLoading ? (
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]"
                    >
                      <div className="aspect-[16/9] w-full bg-white/[0.06] motion-safe:animate-pulse" />
                      <div className="space-y-3 p-5">
                        <div className="h-4 w-24 rounded-full bg-white/10 motion-safe:animate-pulse" />
                        <div className="h-5 w-4/5 rounded bg-white/10 motion-safe:animate-pulse" />
                        <div className="h-4 w-full rounded bg-white/[0.07] motion-safe:animate-pulse" />
                        <div className="h-4 w-2/3 rounded bg-white/[0.07] motion-safe:animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {blogCards.map(({ id, ...card }) => (
                    <BlogCard key={id} {...card} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ================= TESTIMONIALS ================= */}
        <section className="section-y border-y border-border/70 bg-secondary/30">
          <div className="shell">
            <SectionHeading
              title={t("testimonials.title")}
              highlight={t("testimonials.titleHighlight")}
              description={t("testimonials.description")}
              align="center"
            />
            <div className="mt-10">
              <Suspense fallback={null}>
                <TestimonialsMarquee />
              </Suspense>
            </div>
          </div>
        </section>

        {/* ================= PORTFOLIO ================= */}
        <Suspense fallback={null}>
          <PortfolioSection />
        </Suspense>

        {/* ================= CTA ================= */}
        <Suspense fallback={null}>
          <CtaBand />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
};

export default Index;
