import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type ForwardedRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type ReactNode,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Ease } from "@/lib/tween";
import { cn } from "@/lib/utils";
import "./FisheyeCarousel.css";

/* -------------------------------------------------------------------------- */
/*  FisheyeCarousel — an infinite horizontal strip whose cards drift like    */
/*  the reference fisheye band: the centre stays sharp while outer cards    */
/*  stretch taller, tilt in 3D, lift, blur and fade at the screen edges.    */
/*  The strip drifts continuously, pauses on hover, drags with inertia and  */
/*  responds to arrow keys / buttons.                                       */
/* -------------------------------------------------------------------------- */

export type FisheyeCarouselHandle = {
  /** Move one card forward (+1) or backward (-1) in reading order. */
  step: (direction: 1 | -1) => void;
};

type FisheyeCarouselProps<T> = {
  items: readonly T[];
  getKey: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactNode;
  isRtl?: boolean;
  reducedMotion?: boolean;
  /** External pause (e.g. while a video dialog is open). */
  paused?: boolean;
  ariaLabel?: string;
  prevLabel?: string;
  nextLabel?: string;
  className?: string;
};

type Metrics = {
  w: number;
  cw: number;
  ch: number;
  gap: number;
  /** Extra vertical size at the outer edges (fraction of card height). */
  stretch: number;
  /** Upward lift at the outer edges (fraction of card height). */
  lift: number;
  maxRotY: number;
  maxRotZ: number;
  persp: number;
  blurMax: number;
  flare: number;
};

type Tween = { from: number; to: number; start: number; dur: number };

type Engine = {
  offset: number;
  vel: number;
  dirSign: 1 | -1;
  pausedExternal: boolean;
  reducedMotion: boolean;
  dragging: boolean;
  focused: boolean;
  hovered: number;
  inView: boolean;
  intro: boolean;
  introStart: number | null;
  tween: Tween | null;
  suppressUntil: number;
  last: number;
  /** Eased 0..1 multiplier so hover/pause stops and resumes the drift softly. */
  drift: number;
  pointer: { x: number; y: number; inside: boolean };
};

type CardState = {
  shown: boolean | null;
  hover: number;
  blur: number;
  opacity: number;
  z: number;
  transform: string;
};

const DT = 16.6667;
const DRIFT_SPEED = 0.85; // px per 60fps frame (~51px/s, left-to-right)
const INTRO_DURATION = 650; // gentle ease-in to drift speed when the strip enters view
const INERTIA = 0.91;
const MAX_VELOCITY = 46;
const HOVER_SCALE = 0.032;
const TWEEN_MS = 520;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

function FisheyeCarouselInner<T>(
  {
    items,
    getKey,
    renderItem,
    isRtl = false,
    reducedMotion = false,
    paused = false,
    ariaLabel,
    prevLabel = "Previous",
    nextLabel = "Next",
    className,
  }: FisheyeCarouselProps<T>,
  ref: ForwardedRef<FisheyeCarouselHandle>,
) {
  const [copies, setCopies] = useState(1);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);

  const metricsRef = useRef<Metrics>({
    w: 0,
    cw: 360,
    ch: 504,
    gap: 28,
    stretch: 0.13,
    lift: 0.024,
    maxRotY: 19,
    maxRotZ: 1.9,
    persp: 1000,
    blurMax: 1.9,
    flare: 8,
  });
  const elsRef = useRef<HTMLElement[]>([]);
  const statesRef = useRef<CardState[]>([]);
  const xsRef = useRef<Float32Array>(new Float32Array(0));
  const itemsCountRef = useRef(items.length);
  itemsCountRef.current = items.length;
  const copiesRef = useRef(1);
  copiesRef.current = copies;

  const engine = useRef<Engine>({
    offset: 0,
    vel: 0,
    dirSign: isRtl ? -1 : 1,
    pausedExternal: paused,
    reducedMotion,
    dragging: false,
    focused: false,
    hovered: -1,
    inView: true,
    intro: !reducedMotion,
    introStart: null,
    tween: null,
    suppressUntil: 0,
    last: 0,
    drift: reducedMotion ? 0 : 1,
    pointer: { x: 0, y: 0, inside: false },
  });
  // Mirror the latest props into the engine without re-initialising it.
  engine.current.dirSign = isRtl ? -1 : 1;
  engine.current.pausedExternal = paused;
  engine.current.reducedMotion = reducedMotion;
  if (reducedMotion) {
    engine.current.intro = false;
    engine.current.tween = null;
  }

  const slots = useMemo(() => {
    const out: { item: T; index: number; copy: number }[] = [];
    for (let copy = 0; copy < copies; copy += 1) {
      for (let index = 0; index < items.length; index += 1) {
        out.push({ item: items[index], index, copy });
      }
    }
    return out;
  }, [items, copies]);

  const drawNowRef = useRef<(() => void) | null>(null);

  /* ------------------------------------------------------------------ */
  /*  DOM sync + responsive metrics                                      */
  /* ------------------------------------------------------------------ */
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const layer = layerRef.current;
    if (!stage || !layer) return;

    const measure = () => {
      const w = stage.clientWidth || window.innerWidth;
      if (!w) return;

      const mobile = w < 640;
      const tablet = w < 1024;
      let cw: number;
      let gap: number;
      let stretch: number;
      let persp: number;
      let blurMax: number;
      let flare: number;

      if (mobile) {
        cw = Math.min(w * 0.76, 320);
        gap = 12;
        stretch = 0.07;
        persp = 1200;
        blurMax = 1.1;
        flare = 3;
      } else if (tablet) {
        cw = clamp(w * 0.3, 280, 360);
        gap = Math.round(cw * 0.07);
        stretch = 0.12;
        persp = 1100;
        blurMax = 1.6;
        flare = 5;
      } else {
        cw = clamp(w * 0.25, 320, 490);
        gap = Math.round(cw * 0.08);
        stretch = 0.13;
        persp = 1000;
        blurMax = 1.9;
        flare = 8;
      }

      cw = Math.round(cw);
      const ch = Math.round(cw * 1.4);
      const lift = 0.024;
      const stageH = Math.ceil(ch * (1 + stretch + lift * 2)) + 44;

      const m = metricsRef.current;
      m.w = w;
      m.cw = cw;
      m.ch = ch;
      m.gap = gap;
      m.stretch = stretch;
      m.lift = lift;
      m.persp = persp;
      m.blurMax = blurMax;
      m.flare = flare;
      m.maxRotY = mobile ? 12 : tablet ? 16 : 19;
      m.maxRotZ = mobile ? 1.1 : tablet ? 1.6 : 1.9;

      stage.style.height = `${stageH}px`;
      stage.style.setProperty("--fc-w", `${cw}px`);
      stage.style.setProperty("--fc-h", `${ch}px`);

      // Repeat the list only when there are too few items to cover the
      // viewport on both sides of the loop.
      const spanOne = Math.max(1, itemsCountRef.current * (cw + gap));
      const needed = Math.max(1, Math.min(6, Math.ceil((w + cw * 2.4) / spanOne)));
      if (needed !== copiesRef.current) {
        copiesRef.current = needed;
        setCopies(needed);
      }
    };

    const sync = () => {
      const els = Array.from(layer.querySelectorAll<HTMLElement>("[data-fc-card]"));
      elsRef.current = els;
      statesRef.current = els.map(() => ({
        shown: null,
        hover: 0,
        blur: 0,
        opacity: 1,
        z: 0,
        transform: "",
      }));
      xsRef.current = new Float32Array(els.length);
      for (const el of els) {
        el.style.visibility = "hidden";
        el.classList.remove("is-hovered");
      }
      engine.current.hovered = -1;
    };

    measure();
    sync();
    drawNowRef.current?.();

    const ro = new ResizeObserver(() => {
      measure();
      drawNowRef.current?.();
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [slots]);

  /* ------------------------------------------------------------------ */
  /*  Motion engine                                                      */
  /* ------------------------------------------------------------------ */
  useLayoutEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;

    const eng = engine.current;
    let raf = 0;

    const drag = {
      id: null as number | null,
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastT: 0,
      vel: 0,
    };

    const advance = (dt: number, now: number) => {
      if (eng.tween) {
        const tw = eng.tween;
        const p = clamp((now - tw.start) / tw.dur, 0, 1);
        // Cubic ease-in-out starts and lands gently, so arrow steps glide
        // between cards instead of snapping away at full speed.
        const eased = Ease.cubicInOut(p);
        eng.offset = tw.from + (tw.to - tw.from) * eased;
        if (p >= 1) {
          eng.offset = tw.to;
          eng.tween = null;
        }
        return;
      }
      if (eng.dragging) return;

      const isPaused = eng.pausedExternal || eng.focused || eng.hovered >= 0;
      // Ease the drift multiplier toward its target instead of cutting the
      // motion dead, so pausing on hover or resuming afterwards stays fluid.
      const targetDrift = eng.reducedMotion || isPaused ? 0 : 1;
      eng.drift += (targetDrift - eng.drift) * Math.min(1, 0.13 * dt);
      if (Math.abs(targetDrift - eng.drift) < 0.002) eng.drift = targetDrift;
      const base = eng.reducedMotion ? 0 : DRIFT_SPEED * eng.drift;

      let introFactor = 1;
      if (!eng.reducedMotion && eng.intro) {
        if (eng.introStart === null) eng.introStart = now;
        const elapsed = now - eng.introStart;
        if (elapsed >= INTRO_DURATION) {
          eng.intro = false;
        } else {
          // Smoothstep spin-up: zero velocity on entry, no sudden jump.
          introFactor = smoothstep(0, INTRO_DURATION, elapsed);
        }
      }

      eng.offset += (base * introFactor + eng.vel) * dt;
      eng.vel *= Math.pow(INERTIA, dt);
      if (Math.abs(eng.vel) < 0.02) eng.vel = 0;
    };

    const paint = (dt: number) => {
      const m = metricsRef.current;
      const els = elsRef.current;
      const states = statesRef.current;
      const xs = xsRef.current;
      const count = els.length;
      if (!m.w || !count) return;

      const sign = eng.dirSign;
      const step = m.cw + m.gap;
      const span = Math.max(1, count * step);
      const halfW = m.w / 2;

      for (let i = 0; i < count; i += 1) {
        const raw = sign * i * step + eng.offset;
        const wrapped = ((((raw + span / 2) % span) + span) % span) - span / 2;
        xs[i] = wrapped;
      }

      // Hit test the pointer against the stretched cards to pause & lift.
      let hovered = -1;
      if (eng.pointer.inside && !eng.dragging) {
        let best = Infinity;
        for (let i = 0; i < count; i += 1) {
          const nx = xs[i] / halfW;
          const ax = Math.min(Math.abs(nx), 1.35);
          // Outer cards grow taller and lift slightly, forming the gentle arc;
          // the middle of the strip stays flat and sharp.
          const edge = smoothstep(0.35, 0.8, ax);
          const halfCardH = m.ch * 0.5 * (1 + m.stretch * edge);
          const liftY = m.ch * m.lift * edge;
          const dx = Math.abs(eng.pointer.x - xs[i]);
          if (
            dx <= m.cw * 0.5 &&
            Math.abs(eng.pointer.y + liftY) <= halfCardH + 4 &&
            dx < best
          ) {
            best = dx;
            hovered = i;
          }
        }
      }

      if (hovered !== eng.hovered) {
        if (eng.hovered >= 0 && els[eng.hovered]) {
          els[eng.hovered].classList.remove("is-hovered");
        }
        if (hovered >= 0 && els[hovered]) {
          els[hovered].classList.add("is-hovered");
        }
        eng.hovered = hovered;
      }

      for (let i = 0; i < count; i += 1) {
        const el = els[i];
        const st = states[i];
        if (!el || !st) continue;
        const x = xs[i];

        if (Math.abs(x) > halfW + m.cw * 1.12) {
          if (st.shown !== false) {
            el.style.visibility = "hidden";
            st.shown = false;
          }
          continue;
        }
        if (st.shown !== true) {
          el.style.visibility = "visible";
          st.shown = true;
        }

        const nx = x / halfW;
        const ax = Math.min(Math.abs(nx), 1.35);
        const edge = smoothstep(0.35, 0.8, ax);
        // Wide fisheye falloff that drives the classic 3D motion: cards tilt,
        // flare, soften and fade only as they reach the outer screen edges.
        const motionEdge = Math.pow(smoothstep(0.14, 1.06, ax), 1.55);
        const targetHover = i === hovered ? 1 : 0;
        st.hover += (targetHover - st.hover) * Math.min(1, 0.16 * dt);
        if (Math.abs(st.hover - targetHover) < 0.001) st.hover = targetHover;

        const rotY = -nx * m.maxRotY * motionEdge;
        const rotZ = nx * m.maxRotZ * motionEdge;
        const stretchY = 1 + m.stretch * edge;
        const liftY = m.ch * m.lift * edge;
        const scale = 1 + st.hover * HOVER_SCALE;
        const flareX = Math.sign(nx) * m.flare * motionEdge;
        const px = x + flareX;

        const transform =
          `translate3d(${px.toFixed(2)}px, ${(-liftY).toFixed(2)}px, 0) ` +
          `perspective(${m.persp}px) rotateY(${rotY.toFixed(2)}deg) ` +
          `rotateZ(${rotZ.toFixed(2)}deg) ` +
          `scale(${scale.toFixed(4)}, ${(stretchY * scale).toFixed(4)})`;
        if (transform !== st.transform) {
          el.style.transform = transform;
          st.transform = transform;
        }

        // Quantise edge blur to quarter-pixel steps so slow drifts don't
        // rewrite the filter on every frame; large jumps stay invisible.
        const blur = smoothstep(0.7, 1.12, ax) * m.blurMax * (1 - st.hover);
        const targetBlur = blur > 0.3 ? Math.round(blur * 4) / 4 : 0;
        if (Math.abs(targetBlur - st.blur) > 0.12) {
          el.style.filter = targetBlur > 0 ? `blur(${targetBlur.toFixed(2)}px)` : "";
          st.blur = targetBlur;
        }

        const opacity = 1 - smoothstep(0.82, 1.28, ax) * 0.35;
        if (Math.abs(opacity - st.opacity) > 0.01) {
          el.style.opacity = opacity.toFixed(3);
          st.opacity = opacity;
        }

        const z = Math.round((1.6 - ax) * 50) + (hovered === i ? 200 : 0);
        if (z !== st.z) {
          el.style.zIndex = String(z);
          st.z = z;
        }
      }
    };

    drawNowRef.current = () => paint(1);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!eng.inView || document.hidden || !metricsRef.current.w) {
        eng.last = now;
        return;
      }
      let dt = (now - eng.last) / DT;
      if (!Number.isFinite(dt) || dt <= 0) dt = 1;
      dt = clamp(dt, 0.25, 2.5);
      eng.last = now;
      advance(dt, now);
      paint(dt);
    };

    /* --------------------------- pointer ---------------------------- */
    const updatePointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      eng.pointer.x = e.clientX - rect.left - rect.width / 2;
      eng.pointer.y = e.clientY - rect.top - rect.height / 2;
      eng.pointer.inside = true;
    };

    const onStagePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      drag.id = e.pointerId;
      drag.active = false;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastX = e.clientX;
      drag.lastT = performance.now();
      drag.vel = 0;
      eng.tween = null;
      updatePointer(e);
    };

    const onStagePointerMove = (e: PointerEvent) => {
      if (e.pointerId !== drag.id) updatePointer(e);
    };

    const onStagePointerEnter = (e: PointerEvent) => {
      updatePointer(e);
    };

    const onStagePointerLeave = () => {
      eng.pointer.inside = false;
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      if (drag.id === null || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.lastX;
      const totalX = e.clientX - drag.startX;
      const totalY = e.clientY - drag.startY;

      if (!drag.active) {
        if (Math.abs(totalX) > 6 && Math.abs(totalX) > Math.abs(totalY)) {
          drag.active = true;
          eng.dragging = true;
          stage.classList.add("is-dragging");
          if (eng.hovered >= 0 && elsRef.current[eng.hovered]) {
            elsRef.current[eng.hovered].classList.remove("is-hovered");
          }
          eng.hovered = -1;
          try {
            stage.setPointerCapture(e.pointerId);
          } catch {
            /* capture is best-effort */
          }
        } else if (Math.abs(totalY) > 8 && Math.abs(totalY) > Math.abs(totalX)) {
          // Vertical gesture: let the page scroll normally.
          drag.id = null;
          return;
        } else {
          return;
        }
      }

      const nowT = performance.now();
      const frames = Math.max(0.5, (nowT - drag.lastT) / DT);
      if (dx !== 0) drag.vel = dx / frames;
      drag.lastX = e.clientX;
      drag.lastT = nowT;
      eng.offset += dx;
    };

    const finishDrag = (e: PointerEvent, cancelled: boolean) => {
      if (drag.id === null || e.pointerId !== drag.id) return;
      const wasActive = drag.active;
      drag.id = null;
      drag.active = false;
      if (!wasActive) return;

      eng.dragging = false;
      stage.classList.remove("is-dragging");
      try {
        stage.releasePointerCapture(e.pointerId);
      } catch {
        /* capture is best-effort */
      }
      if (cancelled) {
        eng.vel = 0;
      } else {
        eng.vel = clamp(drag.vel * 0.85, -MAX_VELOCITY, MAX_VELOCITY);
        if (Math.abs(eng.vel) < 1.5) eng.vel = 0;
      }
      eng.suppressUntil = performance.now() + 260;

      const rect = stage.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      eng.pointer.inside = inside && e.pointerType === "mouse";
      if (eng.pointer.inside) {
        eng.pointer.x = e.clientX - rect.left - rect.width / 2;
        eng.pointer.y = e.clientY - rect.top - rect.height / 2;
      }
    };

    const onWindowPointerUp = (e: PointerEvent) => finishDrag(e, false);
    const onWindowPointerCancel = (e: PointerEvent) => finishDrag(e, true);

    stage.addEventListener("pointerdown", onStagePointerDown);
    stage.addEventListener("pointermove", onStagePointerMove);
    stage.addEventListener("pointerenter", onStagePointerEnter);
    stage.addEventListener("pointerleave", onStagePointerLeave);
    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerCancel);

    const io = new IntersectionObserver(
      (entries) => {
        eng.inView = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.04, rootMargin: "60px 0px" },
    );
    io.observe(stage);

    paint(1);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      stage.removeEventListener("pointerdown", onStagePointerDown);
      stage.removeEventListener("pointermove", onStagePointerMove);
      stage.removeEventListener("pointerenter", onStagePointerEnter);
      stage.removeEventListener("pointerleave", onStagePointerLeave);
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerCancel);
      drawNowRef.current = null;
    };
  }, []);

  /* ------------------------------------------------------------------ */
  /*  Imperative step + controls                                         */
  /* ------------------------------------------------------------------ */
  const step = useCallback((direction: 1 | -1) => {
    const eng = engine.current;
    const m = metricsRef.current;
    if (!m.w) return;
    const stepPx = m.cw + m.gap;
    const sign = eng.dirSign;
    // Base the next position on the in-flight target so rapid clicks keep
    // advancing instead of snapping back to the nearest card.
    const base = eng.tween ? eng.tween.to : eng.offset;
    const nearest = Math.round((-sign * base) / stepPx);
    const from = eng.offset;
    const to = -sign * (nearest + direction) * stepPx;
    eng.vel = 0;
    eng.tween = { from, to, start: performance.now(), dur: TWEEN_MS };
  }, []);

  useImperativeHandle(ref, () => ({ step }), [step]);

  const handleFocus = (e: ReactFocusEvent<HTMLDivElement>) => {
    // Pause for keyboard navigation only; pointer clicks keep drifting.
    const target = e.target as HTMLElement | null;
    engine.current.focused = !!target?.matches?.(":focus-visible");
  };
  const handleBlur = (e: ReactFocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      engine.current.focused = false;
    }
  };
  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const target = e.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    e.preventDefault();
    const rtl = engine.current.dirSign === -1;
    if (e.key === "ArrowLeft") step(rtl ? 1 : -1);
    else step(rtl ? -1 : 1);
  };
  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    const dx = e.deltaX;
    if (Math.abs(dx) < 0.5 || Math.abs(dx) <= Math.abs(e.deltaY) * 0.75) return;
    const eng = engine.current;
    eng.tween = null;
    eng.vel = 0;
    eng.offset += dx * 1.1;
  };
  const handleClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (performance.now() < engine.current.suppressUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;
  const arrowSide = "clamp(8px, 1.8vw, 28px)";

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className={cn("fc-root", className)}
      onFocusCapture={handleFocus}
      onBlurCapture={handleBlur}
      onKeyDown={handleKeyDown}
      onWheel={handleWheel}
      onClickCapture={handleClickCapture}
    >
      <div ref={stageRef} className="fc-stage">
        <div ref={layerRef} className="fc-layer">
          {slots.map(({ item, index, copy }) => (
            <div
              key={`${copy}-${getKey(item, index)}`}
              data-fc-card=""
              className="fc-card"
              style={{
                width: "var(--fc-w)",
                height: "var(--fc-h)",
                marginLeft: "calc(var(--fc-w) / -2)",
                marginTop: "calc(var(--fc-h) / -2)",
              }}
            >
              {renderItem(item, index)}
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        aria-label={prevLabel}
        title={prevLabel}
        onClick={() => step(-1)}
        className="fc-arrow"
        style={isRtl ? { right: arrowSide } : { left: arrowSide }}
      >
        <PrevIcon className="h-5 w-5" aria-hidden />
      </button>
      <button
        type="button"
        aria-label={nextLabel}
        title={nextLabel}
        onClick={() => step(1)}
        className="fc-arrow"
        style={isRtl ? { left: arrowSide } : { right: arrowSide }}
      >
        <NextIcon className="h-5 w-5" aria-hidden />
      </button>
    </div>
  );
}

const FisheyeCarousel = forwardRef(FisheyeCarouselInner) as <T>(
  props: FisheyeCarouselProps<T> & { ref?: ForwardedRef<FisheyeCarouselHandle> },
) => ReactElement;

export default FisheyeCarousel;
