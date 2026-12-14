import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";
import showcaseTraining from "@/assets/services/showcase-training.jpg";
import serviceAcademic from "@/assets/services/service-academic.jpg";
import serviceTranslation from "@/assets/services/service-translation.jpg";
import serviceDigitalSolutions from "@/assets/services/service-digital-solutions.jpg";
import "./ServiceShowcase.css";

/* -------------------------------------------------------------------------- */
/*  Service showcase — the Blendy-style arch carousel, rebuilt as a site       */
/*  section. A single intact service name sits opposite the arch photograph,   */
/*  the photograph grows out of a gilded shelf, and the whole panel ends on a  */
/*  brass ledge that reads as a second shelf.                                  */
/* -------------------------------------------------------------------------- */

type SlideCopy = {
  tab: string;
  word: string;
  description: string;
  chips: string[];
};

type ShowcaseCopy = {
  badge: string;
  title: string;
  titleHighlight: string;
  description: string;
  cta: string;
  prev: string;
  next: string;
  tablist: string;
  training: SlideCopy;
  academic: SlideCopy;
  translation: SlideCopy;
  digital: SlideCopy;
};

const SLIDE_META = [
  {
    key: "training",
    image: showcaseTraining,
    href: "/services#training",
    bg: "#F7EFDF",
    tint: "rgba(216,178,108,.24)",
    position: "50% 28%",
  },
  {
    key: "academic",
    image: serviceAcademic,
    href: "/academic-services",
    bg: "#EFF3FA",
    tint: "rgba(86,126,196,.16)",
    position: "50% 42%",
  },
  {
    key: "translation",
    image: serviceTranslation,
    href: "/services#translation",
    bg: "#EEF5EF",
    tint: "rgba(88,152,120,.16)",
    position: "50% 50%",
  },
  {
    key: "digital",
    image: serviceDigitalSolutions,
    href: "/digital-solutions",
    bg: "#F2EFF9",
    tint: "rgba(116,96,190,.16)",
    position: "50% 50%",
  },
] as const;

const LAYER_FACTORS = {
  word: 0.4,
  shadow: 0.3,
  photo: 0.15,
  chips: 0.55,
  ornament: 0.75,
} as const;

const EASE = "cubic-bezier(0.22, 0.8, 0.3, 1)";
const DURATION = 970;
const AUTOPLAY = 4400;
const PAUSE_AFTER = 6000;
const MOBILE_QUERY = "(max-width: 899px)";

const COVER_T = [0, 0.031, 0.134, 0.206, 0.278, 0.34, 0.412, 0.485, 0.546, 0.583, 0.62, 0.69, 0.79, 0.85, 0.93, 1];
const COVER_C = [0, 0.006, 0.012, 0.023, 0.047, 0.07, 0.105, 0.158, 0.246, 0.55, 0.825, 0.9, 0.94, 0.956, 0.975, 1];

const coverAt = (t: number) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  for (let i = 1; i < COVER_T.length; i += 1) {
    if (t <= COVER_T[i]) {
      const t0 = COVER_T[i - 1];
      const t1 = COVER_T[i];
      const c0 = COVER_C[i - 1];
      const c1 = COVER_C[i];
      const k = (t - t0) / (t1 - t0);
      const smooth = k * k * (3 - 2 * k);
      return c0 + (c1 - c0) * smooth;
    }
  }
  return 1;
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const easeOutQuad = (value: number) => value * (2 - value);

const layersOf = (slide: HTMLElement | null) =>
  slide ? Array.from(slide.querySelectorAll<HTMLElement>("[data-layer]")) : [];

const ServiceShowcase = () => {
  const { t, i18n } = useTranslation();
  const copy = t("showcase", { returnObjects: true }) as unknown as ShowcaseCopy;
  const reducedMotion = usePrefersReducedMotion();
  const isRtl = i18n.dir(i18n.language) === "rtl";
  const uid = useId().replace(/:/g, "");

  const slides = SLIDE_META.map((meta) => ({
    ...meta,
    ...copy[meta.key],
  }));

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const tabsRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const underlineRef = useRef<HTMLSpanElement>(null);

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);

  const uRef = useRef(1);
  const busyRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const transitionRef = useRef<{ from: HTMLDivElement; to: HTMLDivElement; index: number } | null>(null);
  const openingRef = useRef<Animation[]>([]);
  const openedRef = useRef(false);
  const lastInteraction = useRef(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const goToRef = useRef<(index: number, dir: 1 | -1) => void>(() => undefined);

  const pause = useCallback(() => {
    lastInteraction.current = Date.now();
  }, []);

  const setUnderline = useCallback((index: number, instant: boolean) => {
    const nav = tabsRef.current;
    const button = tabRefs.current[index];
    const underline = underlineRef.current;
    if (!nav || !button || !underline) return;

    const navRect = nav.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();

    if (instant) underline.style.transition = "none";
    underline.style.top = `${buttonRect.bottom - navRect.top + 4}px`;
    underline.style.width = `${buttonRect.width}px`;
    underline.style.transform = `translateX(${buttonRect.left - navRect.left}px)`;
    if (instant) {
      void underline.offsetWidth;
      underline.style.transition = "";
    }
  }, []);

  const finishOpening = useCallback(() => {
    openingRef.current.forEach((animation) => {
      try {
        animation.cancel();
      } catch {
        /* ignore */
      }
    });
    openingRef.current = [];
    slideRefs.current.forEach((slide) => {
      layersOf(slide).forEach((layer) => {
        layer.style.transform = "";
      });
    });
  }, []);

  const layout = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const width = stage.clientWidth;
    if (!width) return;

    const mobile = window.matchMedia(MOBILE_QUERY).matches;
    const u = mobile ? width / 640 : width / 1440;
    uRef.current = u;
    stage.style.setProperty("--u", `${u}px`);

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.font = "800 100px Cairo, system-ui, sans-serif";
    ctx.direction = "rtl";

    slides.forEach((slide, index) => {
      const word = wordRefs.current[index];
      if (!word) return;
      const measured = ctx.measureText(slide.word).width || 1;

      let size: number;
      if (mobile) {
        const visibleWidth = Math.min(1440, width / u);
        size = Math.min(460, (visibleWidth * 0.92) / (measured / 100));
      } else {
        const archRight = 250 + 174;
        const maxWord = 1440 - 56 - (archRight + 60);
        size = Math.min(300, maxWord / (measured / 100));
      }

      word.style.fontSize = `${size * u}px`;
    });

    setUnderline(activeRef.current, true);
  }, [slides, setUnderline]);

  /* Keep the newest callbacks available to long-lived listeners. */
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    if (typeof ResizeObserver === "undefined") {
      layoutRef.current();
      return;
    }

    const observer = new ResizeObserver(() => layoutRef.current());
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const nav = tabsRef.current;
    if (!nav || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setUnderline(activeRef.current, true));
    observer.observe(nav);
    return () => observer.disconnect();
  }, [setUnderline]);

  useLayoutEffect(() => {
    layout();
  }, [layout]);

  useEffect(() => {
    setUnderline(active, true);
  }, [active, setUnderline]);

  /* Fonts settle after first paint; remeasure once Cairo is ready. */
  useEffect(() => {
    let cancelled = false;
    const remeasure = () => {
      if (!cancelled) layoutRef.current();
    };
    document.fonts?.load("800 100px Cairo").then(remeasure).catch(() => undefined);
    document.fonts?.ready.then(remeasure).catch(() => undefined);
    const failsafe = window.setTimeout(remeasure, 1500);
    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
    };
  }, []);

  /* Only animate and autoplay while the section is actually on screen. */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.18 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  /* Warm the remaining arch photographs once the section is close. */
  useEffect(() => {
    if (!inView) return;
    SLIDE_META.forEach((meta) => {
      const image = new Image();
      image.src = meta.image;
    });
  }, [inView]);

  const finishTransition = useCallback(
    (from: HTMLDivElement, to: HTMLDivElement, index: number) => {
      from.style.clipPath = "";
      from.classList.remove("is-active");
      from.setAttribute("aria-hidden", "true");
      to.classList.remove("is-under");
      to.classList.add("is-active");
      to.setAttribute("aria-hidden", "false");

      slideRefs.current.forEach((slide, slideIndex) => {
        if (!slide) return;
        slide.style.clipPath = "";
        layersOf(slide).forEach((layer) => {
          layer.style.transform = "";
        });
        if (slideIndex !== index) slide.classList.remove("is-active", "is-under");
      });

      activeRef.current = index;
      busyRef.current = false;
      transitionRef.current = null;
      rafRef.current = null;
      setActive(index);
      setUnderline(index, true);
    },
    [setUnderline],
  );

  const goTo = useCallback(
    (index: number, dir: 1 | -1) => {
      if (index === activeRef.current || busyRef.current) return;
      finishOpening();

      const from = slideRefs.current[activeRef.current];
      const to = slideRefs.current[index];
      if (!from || !to) return;

      if (reducedMotion) {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        transitionRef.current = null;
        finishTransition(from, to, index);
        return;
      }

      busyRef.current = true;
      to.classList.add("is-under");
      to.setAttribute("aria-hidden", "false");
      setUnderline(index, false);
      transitionRef.current = { from, to, index };

      const frameWidth = 1440 * uRef.current;
      const startedAt = performance.now();

      const tick = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / DURATION);
        const cover = coverAt(progress);

        from.style.clipPath =
          dir < 0
            ? `inset(0 0 0 ${cover * 100}%)`
            : `inset(0 ${cover * 100}% 0 0)`;

        layersOf(from).forEach((layer) => {
          const name = layer.dataset.layer as keyof typeof LAYER_FACTORS;
          const factor = LAYER_FACTORS[name] ?? 0;
          layer.style.transform = `translateX(${dir * cover * 0.14 * factor * frameWidth}px)`;
        });

        const incoming = easeOutQuad(clamp01((progress - 0.5) / 0.42));
        layersOf(to).forEach((layer) => {
          const name = layer.dataset.layer as keyof typeof LAYER_FACTORS;
          const factor = LAYER_FACTORS[name] ?? 0;
          layer.style.transform = `translateX(${dir * (1 - incoming) * factor * frameWidth}px)`;
        });

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          finishTransition(from, to, index);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [finishOpening, finishTransition, reducedMotion, setUnderline],
  );

  goToRef.current = goTo;

  const next = useCallback(() => {
    goTo((activeRef.current + 1) % slides.length, -1);
  }, [goTo, slides.length]);

  const previous = useCallback(() => {
    goTo((activeRef.current - 1 + slides.length) % slides.length, 1);
  }, [goTo, slides.length]);

  /* Signature opening: layers slide in from the reading edge once. */
  useEffect(() => {
    if (!inView || openedRef.current) return;
    openedRef.current = true;
    if (reducedMotion) return;

    const slide = slideRefs.current[activeRef.current];
    if (!slide) return;

    const frameWidth = 1440 * uRef.current;
    layersOf(slide).forEach((layer) => {
      const name = layer.dataset.layer as keyof typeof LAYER_FACTORS;
      const factor = LAYER_FACTORS[name] ?? 0;
      const offset = factor * frameWidth;
      layer.style.transform = `translateX(${offset}px)`;
      const animation = layer.animate(
        [{ transform: `translateX(${offset}px)` }, { transform: "translateX(0px)" }],
        { duration: 900, easing: EASE, fill: "none" },
      );
      animation.onfinish = () => {
        layer.style.transform = "";
      };
      openingRef.current.push(animation);
    });
  }, [inView, reducedMotion]);

  /* Autoplay: calmer than the reference, pauses on hover/focus and after use. */
  useEffect(() => {
    if (reducedMotion || !inView || hovered || focusWithin) return;

    const id = window.setInterval(() => {
      if (busyRef.current) return;
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastInteraction.current < PAUSE_AFTER) return;
      goToRef.current((activeRef.current + 1) % slides.length, -1);
    }, AUTOPLAY);

    return () => window.clearInterval(id);
  }, [focusWithin, hovered, inView, reducedMotion, slides.length]);

  useEffect(() => {
    const onResize = () => {
      if (transitionRef.current) {
        const { from, to, index } = transitionRef.current;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        finishTransition(from, to, index);
      }
      finishOpening();
      layoutRef.current();
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [finishOpening, finishTransition]);

  useEffect(() => {
    const onPointerUp = (event: PointerEvent) => {
      const start = pointerStart.current;
      pointerStart.current = null;
      if (!start) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        pause();
        if (dx < 0) next();
        else previous();
      }
    };

    window.addEventListener("pointerup", onPointerUp);
    return () => window.removeEventListener("pointerup", onPointerUp);
  }, [next, pause, previous]);

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      openingRef.current.forEach((animation) => {
        try {
          animation.cancel();
        } catch {
          /* ignore */
        }
      });
    },
    [],
  );

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const forwardKey = isRtl ? "ArrowLeft" : "ArrowRight";
    const backKey = isRtl ? "ArrowRight" : "ArrowLeft";
    let nextIndex: number | null = null;

    if (event.key === forwardKey) nextIndex = (active + 1) % slides.length;
    else if (event.key === backKey) nextIndex = (active - 1 + slides.length) % slides.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = slides.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    pause();
    goTo(nextIndex, nextIndex > active ? -1 : 1);
    tabRefs.current[nextIndex]?.focus();
  };

  const handleStageKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const forwardKey = isRtl ? "ArrowLeft" : "ArrowRight";
    const backKey = isRtl ? "ArrowRight" : "ArrowLeft";
    if (event.key === forwardKey) {
      event.preventDefault();
      pause();
      next();
    } else if (event.key === backKey) {
      event.preventDefault();
      pause();
      previous();
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    /* Remember where the gesture began, but never pause here: a touch that
       starts on the stage is usually the beginning of a vertical page scroll,
       and a 6s autoplay hold on every scroll made the first slide feel stuck.
       A real horizontal swipe pauses when it commits, in the pointerup
       handler below. */
    pointerStart.current = { x: event.clientX, y: event.clientY };
  };

  const activeSlide = slides[active];
  const ForwardIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <section
      ref={sectionRef}
      className="svc-showcase relative overflow-hidden bg-paper pb-0 pt-14 md:pt-20"
      aria-labelledby={`${uid}-showcase-title`}
    >
      <div className="svc-showcase-glow pointer-events-none absolute inset-0" aria-hidden />
      <div className="pattern-lattice pointer-events-none absolute inset-0 opacity-[0.03]" aria-hidden />

      <div className="shell relative pb-20 md:pb-14">
        <div className="svc-head">
          <div className="svc-head-copy">
            <span className="svc-kicker">
              <span className="svc-kicker-dot" aria-hidden />
              {copy.badge}
            </span>
            <h2 id={`${uid}-showcase-title`} className="svc-title">
              {copy.title}{" "}
              <span className="text-gradient-brand">{copy.titleHighlight}</span>
            </h2>
            <span className="rule-gold" aria-hidden />
            <p className="svc-sub">{copy.description}</p>
          </div>

          <div
            ref={tabsRef}
            className="svc-tabs"
            role="tablist"
            aria-label={copy.tablist}
            onKeyDown={handleTabKeyDown}
          >
            {slides.map((slide, index) => (
              <button
                key={slide.key}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`${uid}-tab-${index}`}
                aria-controls={`${uid}-panel-${index}`}
                aria-selected={active === index}
                tabIndex={active === index ? 0 : -1}
                className={cn("svc-tab", active === index && "is-active")}
                onClick={() => {
                  pause();
                  if (busyRef.current) return;
                  if (index === activeRef.current) {
                    setUnderline(index, false);
                    return;
                  }
                  goTo(index, index > activeRef.current ? -1 : 1);
                }}
              >
                {slide.tab}
              </button>
            ))}
            <span ref={underlineRef} className="svc-underline" aria-hidden />
          </div>
        </div>

        <div
          ref={stageRef}
          className="svc-stage"
          role="region"
          aria-roledescription="carousel"
          aria-label={copy.tablist}
          tabIndex={0}
          onKeyDown={handleStageKeyDown}
          onPointerDown={handlePointerDown}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") setHovered(true);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setHovered(false);
          }}
          onFocusCapture={() => setFocusWithin(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setFocusWithin(false);
            }
          }}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.key}
              ref={(element) => {
                slideRefs.current[index] = element;
              }}
              className={cn("svc-slide", active === index && "is-active")}
              id={`${uid}-panel-${index}`}
              role="tabpanel"
              aria-labelledby={`${uid}-tab-${index}`}
              aria-hidden={active !== index}
              style={
                {
                  "--svc-bg": slide.bg,
                  "--svc-tint": slide.tint,
                } as CSSProperties
              }
            >
              <div className="svc-frame">
                <div className="svc-layer svc-layer-word" data-layer="word">
                  <span
                    className="svc-word"
                    ref={(element) => {
                      wordRefs.current[index] = element;
                    }}
                  >
                    {slide.word}
                  </span>
                  <p className="svc-desc">{slide.description}</p>
                </div>

                <div className="svc-layer svc-layer-shadow" data-layer="shadow">
                  <span className="svc-floor" aria-hidden />
                </div>

                <div className="svc-layer svc-layer-photo" data-layer="photo">
                  <span className="svc-arch-ring" aria-hidden />
                  <span className="svc-arch-ring inner" aria-hidden />
                  <div className="svc-arch">
                    <img
                      src={slide.image}
                      alt=""
                      loading={index === 0 ? "eager" : "lazy"}
                      decoding="async"
                      draggable={false}
                      style={{ objectPosition: slide.position }}
                    />
                  </div>
                  <span className="svc-shelf" aria-hidden>
                    <i />
                    <i />
                  </span>
                </div>

                <div className="svc-layer svc-layer-chips" data-layer="chips">
                  {slide.chips.map((chip, chipIndex) => (
                    <span className="svc-chip" key={chip}>
                      <span
                        className="svc-chip-inner"
                        style={
                          {
                            "--svc-bob": `${(3.4 + chipIndex * 0.23).toFixed(2)}s`,
                            "--svc-delay": `${(-chipIndex * 0.8).toFixed(2)}s`,
                          } as CSSProperties
                        }
                      >
                        <span className="svc-chip-dot" aria-hidden />
                        {chip}
                      </span>
                    </span>
                  ))}
                </div>

                <div className="svc-layer svc-layer-ornament" data-layer="ornament">
                  <span className="svc-ornament one" aria-hidden />
                  <span className="svc-ornament two" aria-hidden />
                </div>
              </div>
            </div>
          ))}

          <span className="svc-noise" aria-hidden />
        </div>

        <div className="svc-controls">
          <Link to={activeSlide.href} className="svc-cta" onClick={pause}>
            {copy.cta}
            <ForwardIcon className="h-4 w-4" aria-hidden />
          </Link>

          <div className="svc-nav">
            <span className="svc-count" dir="ltr" aria-hidden>
              {String(active + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>
            <button className="svc-arrow" type="button" aria-label={copy.prev} onClick={() => { pause(); previous(); }}>
              <ArrowRight className="h-5 w-5" aria-hidden />
            </button>
            <button className="svc-arrow" type="button" aria-label={copy.next} onClick={() => { pause(); next(); }}>
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
      </div>

      <div className="svc-ledge" aria-hidden>
        <span className="svc-ledge-gem" />
      </div>
    </section>
  );
};

export default ServiceShowcase;
