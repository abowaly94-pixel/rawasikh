/**
 * A small, dependency-free tween/timeline engine modelled on CreateJS TweenJS.
 *
 * It keeps the parts of TweenJS that make choreography readable — chained
 * steps (`.to`, `.fromTo`, `.wait`, `.set`, `.call`), looping sequences, the
 * Penner easing collection, and a `Timeline` that synchronises several tweens
 * — while fitting the site's React lifecycle and reduced-motion rules.
 *
 * Numeric object properties are interpolated directly. DOM elements accept a
 * compact set of compositor-friendly style properties: transform components
 * (`x`, `y`, `xPercent`, `yPercent`, `scale`, `scaleX`, `scaleY`, `rotate`,
 * `rotateX`, `rotateY`, `skewX`, `skewY`), `opacity`, and CSS custom properties
 * (`--name`, stored unitless). Everything is written straight to inline style,
 * so animating never triggers a React render.
 *
 * Example:
 *   timeline()
 *     .add(
 *       tween(el).fromTo(
 *         { yPercent: 100, skewY: 4 },
 *         { yPercent: 0, skewY: 0 },
 *         900,
 *         Ease.quartOut,
 *       ),
 *       0,
 *     )
 *     .add(
 *       tween(badge, { loop: true })
 *         .fromTo({ y: 0 }, { y: -6 }, 2400, Ease.sineInOut)
 *         .to({ y: 0 }, 2400, Ease.sineInOut),
 *       0,
 *     )
 *     .play();
 */

export type EaseFn = (t: number) => number;

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);

const round = (value: number, digits = 3) => {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
};

/* -------------------------------------------------------------------------- */
/*  Ease — Robert Penner equations, matching TweenJS's single-arg signatures  */
/* -------------------------------------------------------------------------- */

const get = (amount: number): EaseFn => {
  const clamped = Math.max(-1, Math.min(1, amount));
  return (t) => {
    if (clamped === 0) return t;
    if (clamped < 0) return t * (t * -clamped + 1 + clamped);
    return t * ((2 - t) * clamped + (1 - clamped));
  };
};

const getPowIn = (power: number): EaseFn => (t) => Math.pow(t, power);

const getPowOut = (power: number): EaseFn => (t) => 1 - Math.pow(1 - t, power);

const getPowInOut = (power: number): EaseFn => (t) => {
  const scaled = t * 2;
  if (scaled < 1) return 0.5 * Math.pow(scaled, power);
  return 1 - 0.5 * Math.abs(Math.pow(2 - scaled, power));
};

const sineIn: EaseFn = (t) => 1 - Math.cos((t * Math.PI) / 2);
const sineOut: EaseFn = (t) => Math.sin((t * Math.PI) / 2);
const sineInOut: EaseFn = (t) => -0.5 * (Math.cos(Math.PI * t) - 1);

const expoIn: EaseFn = (t) => (t === 0 ? 0 : Math.pow(2, 10 * (t - 1)));
const expoOut: EaseFn = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
const expoInOut: EaseFn = (t) => {
  if (t === 0 || t === 1) return t;
  const scaled = t * 2;
  return scaled < 1
    ? 0.5 * Math.pow(2, 10 * (scaled - 1))
    : 0.5 * (2 - Math.pow(2, -10 * (scaled - 1)));
};

const circIn: EaseFn = (t) => -(Math.sqrt(1 - t * t) - 1);
const circOut: EaseFn = (t) => {
  const u = t - 1;
  return Math.sqrt(1 - u * u);
};
const circInOut: EaseFn = (t) => {
  const scaled = t * 2;
  if (scaled < 1) return -0.5 * (Math.sqrt(1 - scaled * scaled) - 1);
  const u = scaled - 2;
  return 0.5 * (Math.sqrt(1 - u * u) + 1);
};

const getBackIn = (amount: number): EaseFn => (t) =>
  t * t * ((amount + 1) * t - amount);

const getBackOut = (amount: number): EaseFn => (t) => {
  const u = t - 1;
  return u * u * ((amount + 1) * u + amount) + 1;
};

const getBackInOut = (amount: number): EaseFn => {
  const strength = amount * 1.525;
  return (t) => {
    let scaled = t * 2;
    if (scaled < 1) {
      return 0.5 * (scaled * scaled * ((strength + 1) * scaled - strength));
    }
    scaled -= 2;
    return 0.5 * (scaled * scaled * ((strength + 1) * scaled + strength) + 2);
  };
};

const bounceOut: EaseFn = (t) => {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) {
    const u = t - 1.5 / 2.75;
    return 7.5625 * u * u + 0.75;
  }
  if (t < 2.5 / 2.75) {
    const u = t - 2.25 / 2.75;
    return 7.5625 * u * u + 0.9375;
  }
  const u = t - 2.625 / 2.75;
  return 7.5625 * u * u + 0.984375;
};

const bounceIn: EaseFn = (t) => 1 - bounceOut(1 - t);

const bounceInOut: EaseFn = (t) =>
  t < 0.5 ? bounceIn(t * 2) * 0.5 : bounceOut(t * 2 - 1) * 0.5 + 0.5;

const getElasticIn = (amplitude: number, period: number): EaseFn => {
  const pi2 = Math.PI * 2;
  const s = (period / pi2) * Math.asin(1 / amplitude);
  return (t) => {
    if (t === 0 || t === 1) return t;
    const u = t - 1;
    return -(amplitude * Math.pow(2, 10 * u) * Math.sin(((u - s) * pi2) / period));
  };
};

const getElasticOut = (amplitude: number, period: number): EaseFn => {
  const pi2 = Math.PI * 2;
  const s = (period / pi2) * Math.asin(1 / amplitude);
  return (t) => {
    if (t === 0 || t === 1) return t;
    return amplitude * Math.pow(2, -10 * t) * Math.sin(((t - s) * pi2) / period) + 1;
  };
};

const getElasticInOut = (amplitude: number, period: number): EaseFn => {
  const pi2 = Math.PI * 2;
  const s = (period / pi2) * Math.asin(1 / amplitude);
  return (t) => {
    const scaled = t * 2;
    if (scaled < 1) {
      const u = scaled - 1;
      return -0.5 * (amplitude * Math.pow(2, 10 * u) * Math.sin(((u - s) * pi2) / period));
    }
    const u = scaled - 1;
    return amplitude * Math.pow(2, -10 * u) * Math.sin(((u - s) * pi2) / period) * 0.5 + 1;
  };
};

export const Ease = {
  linear: ((t: number) => t) as EaseFn,
  get none() {
    return Ease.linear;
  },
  get,
  getPowIn,
  getPowOut,
  getPowInOut,
  quadIn: getPowIn(2),
  quadOut: getPowOut(2),
  quadInOut: getPowInOut(2),
  cubicIn: getPowIn(3),
  cubicOut: getPowOut(3),
  cubicInOut: getPowInOut(3),
  quartIn: getPowIn(4),
  quartOut: getPowOut(4),
  quartInOut: getPowInOut(4),
  quintIn: getPowIn(5),
  quintOut: getPowOut(5),
  quintInOut: getPowInOut(5),
  sineIn,
  sineOut,
  sineInOut,
  expoIn,
  expoOut,
  expoInOut,
  circIn,
  circOut,
  circInOut,
  getBackIn,
  getBackOut,
  getBackInOut,
  backIn: getBackIn(1.7),
  backOut: getBackOut(1.7),
  backInOut: getBackInOut(1.7),
  bounceIn,
  bounceOut,
  bounceInOut,
  getElasticIn,
  getElasticOut,
  getElasticInOut,
  elasticIn: getElasticIn(1, 0.3),
  elasticOut: getElasticOut(1, 0.3),
  elasticInOut: getElasticInOut(1, 0.3 * 1.5),
};

/* -------------------------------------------------------------------------- */
/*  DOM style targets                                                         */
/* -------------------------------------------------------------------------- */

export type TweenValues = Record<string, number>;
export type TweenTarget = object;

type StyledElement = HTMLElement | SVGElement;

const isElement = (target: TweenTarget): target is StyledElement =>
  typeof Element !== "undefined" && target instanceof Element;

const TRANSFORM_KEYS = new Set([
  "x",
  "y",
  "xPercent",
  "yPercent",
  "rotate",
  "rotateX",
  "rotateY",
  "skewX",
  "skewY",
  "scale",
  "scaleX",
  "scaleY",
]);

const ELEMENT_DEFAULTS: TweenValues = {
  x: 0,
  y: 0,
  xPercent: 0,
  yPercent: 0,
  rotate: 0,
  rotateX: 0,
  rotateY: 0,
  skewX: 0,
  skewY: 0,
  scale: 1,
  scaleX: 1,
  scaleY: 1,
  opacity: 1,
};

const elementStates = new WeakMap<Element, TweenValues>();

const getElementState = (element: Element): TweenValues => {
  let state = elementStates.get(element);
  if (!state) {
    state = {};
    elementStates.set(element, state);
  }
  return state;
};

const readElementValue = (element: Element, property: string): number => {
  const state = getElementState(element);
  if (state[property] !== undefined) return state[property];

  let value = ELEMENT_DEFAULTS[property] ?? 0;
  if (property === "opacity" && typeof getComputedStyle !== "undefined") {
    const computed = parseFloat(getComputedStyle(element).opacity);
    if (Number.isFinite(computed)) value = computed;
  }
  state[property] = value;
  return value;
};

/** Forget cached inline values; call after clearing styles yourself. */
export const resetTweenTarget = (element: Element) => {
  elementStates.delete(element);
};

const writeElementProps = (element: StyledElement, props: TweenValues) => {
  const state = getElementState(element);
  let touchesTransform = false;

  for (const key in props) {
    const value = props[key];
    if (!Number.isFinite(value)) continue;
    state[key] = value;

    if (TRANSFORM_KEYS.has(key)) {
      touchesTransform = true;
    } else if (key === "opacity") {
      element.style.opacity = String(round(value, 4));
    } else if (key.startsWith("--")) {
      element.style.setProperty(key, String(round(value, 4)));
    }
  }

  if (!touchesTransform) return;

  const parts: string[] = [];
  const x = state.x ?? 0;
  const y = state.y ?? 0;
  if (x !== 0 || y !== 0) {
    parts.push(`translate3d(${round(x)}px, ${round(y)}px, 0)`);
  }

  const xPercent = state.xPercent ?? 0;
  const yPercent = state.yPercent ?? 0;
  if (xPercent !== 0 || yPercent !== 0) {
    parts.push(`translate(${round(xPercent)}%, ${round(yPercent)}%)`);
  }

  if (state.rotate) parts.push(`rotate(${round(state.rotate)}deg)`);
  if (state.rotateX) parts.push(`rotateX(${round(state.rotateX)}deg)`);
  if (state.rotateY) parts.push(`rotateY(${round(state.rotateY)}deg)`);

  const skewX = state.skewX ?? 0;
  const skewY = state.skewY ?? 0;
  if (skewX !== 0 || skewY !== 0) {
    parts.push(`skew(${round(skewX)}deg, ${round(skewY)}deg)`);
  }

  const scaleX = (state.scale ?? 1) * (state.scaleX ?? 1);
  const scaleY = (state.scale ?? 1) * (state.scaleY ?? 1);
  if (Math.abs(scaleX - 1) > 0.00001 || Math.abs(scaleY - 1) > 0.00001) {
    parts.push(`scale(${round(scaleX, 4)}, ${round(scaleY, 4)})`);
  }

  if (parts.length > 0) {
    element.style.transform = parts.join(" ");
  } else {
    element.style.removeProperty("transform");
  }
};

const applyValues = (target: TweenTarget, props: TweenValues) => {
  if (isElement(target)) {
    writeElementProps(target, props);
    return;
  }
  const record = target as Record<string, unknown>;
  for (const key in props) record[key] = props[key];
};

/* -------------------------------------------------------------------------- */
/*  Shared rAF scheduler                                                      */
/* -------------------------------------------------------------------------- */

type Tickable = { _tick: (dt: number) => void };

const ticking = new Set<Tickable>();
let rafHandle = 0;
let lastFrame = 0;

const runFrame = (now: number) => {
  rafHandle = 0;
  const dt = lastFrame > 0 ? Math.min(80, Math.max(0, now - lastFrame)) : 0;
  lastFrame = now;

  // Snapshot so instances destroyed inside a callback never run twice.
  for (const item of Array.from(ticking)) {
    if (!ticking.has(item)) continue;
    item._tick(dt);
  }

  if (ticking.size > 0) {
    rafHandle = requestAnimationFrame(runFrame);
  } else {
    lastFrame = 0;
  }
};

const startTicking = (item: Tickable) => {
  if (typeof requestAnimationFrame === "undefined") return;
  const wasEmpty = ticking.size === 0;
  ticking.add(item);
  if (wasEmpty) {
    lastFrame = performance.now();
    if (!rafHandle) rafHandle = requestAnimationFrame(runFrame);
  }
};

const stopTicking = (item: Tickable) => {
  ticking.delete(item);
};

/* -------------------------------------------------------------------------- */
/*  Tween                                                                     */
/* -------------------------------------------------------------------------- */

export interface TweenOptions {
  paused?: boolean;
  /** `true` loops forever; a number replays that many times after the first run. */
  loop?: boolean | number;
  onUpdate?: (progress: number) => void;
  onComplete?: () => void;
  onLoop?: () => void;
}

type Step = {
  kind: "to" | "fromTo" | "set" | "wait" | "call";
  target: TweenTarget;
  from?: TweenValues;
  to?: TweenValues;
  props?: TweenValues;
  duration: number;
  ease: EaseFn;
  fn?: () => void;
};

type ResolvedStep = Step & {
  start: number;
  resolvedFrom?: TweenValues;
  staticFrom?: TweenValues;
};

const toLoopsRemaining = (loop: boolean | number | undefined): number => {
  if (loop === true) return Infinity;
  if (typeof loop === "number") return Math.max(0, Math.floor(loop));
  return 0;
};

export class Tween {
  private readonly _target: TweenTarget;
  private readonly _steps: Step[] = [];
  private _resolved: ResolvedStep[] = [];
  private _duration = 0;
  private _time = 0;
  private _prepared = false;
  private _playing = false;
  private _pending = false;
  private _manual = false;
  private _manualCompleted = false;
  private _completed = false;
  private _destroyed = false;
  private _firedCalls = new Set<ResolvedStep>();
  private _initialLoops: number;
  private _loopsRemaining: number;
  private _onUpdate?: (progress: number) => void;
  private _onComplete?: () => void;
  private _onLoop?: () => void;

  constructor(target: TweenTarget, options: TweenOptions = {}) {
    this._target = target;
    this._initialLoops = toLoopsRemaining(options.loop);
    this._loopsRemaining = this._initialLoops;
    this._onUpdate = options.onUpdate;
    this._onComplete = options.onComplete;
    this._onLoop = options.onLoop;

    if (options.paused !== true) {
      this._playing = true;
      this._pending = true;
      startTicking(this);
    }
  }

  /** Tween to the given values over `duration` ms. */
  to(props: TweenValues, duration = 0, ease: EaseFn = Ease.linear): this {
    this._steps.push({
      kind: "to",
      target: this._target,
      to: props,
      duration: Math.max(0, duration),
      ease,
    });
    this._prepared = false;
    return this;
  }

  /** Start from `from` and tween to `to` over `duration` ms. */
  fromTo(
    from: TweenValues,
    to: TweenValues,
    duration = 0,
    ease: EaseFn = Ease.linear,
  ): this {
    this._steps.push({
      kind: "fromTo",
      target: this._target,
      from,
      to,
      duration: Math.max(0, duration),
      ease,
    });
    this._prepared = false;
    return this;
  }

  /** Set values instantly, without consuming time. */
  set(props: TweenValues): this {
    this._steps.push({
      kind: "set",
      target: this._target,
      props,
      duration: 0,
      ease: Ease.linear,
    });
    this._prepared = false;
    return this;
  }

  /** Hold the current state for `duration` ms. */
  wait(duration: number): this {
    this._steps.push({
      kind: "wait",
      target: this._target,
      duration: Math.max(0, duration),
      ease: Ease.linear,
    });
    this._prepared = false;
    return this;
  }

  /** Run a callback when this point in the sequence is reached. */
  call(fn: () => void): this {
    this._steps.push({
      kind: "call",
      target: this._target,
      duration: 0,
      ease: Ease.linear,
      fn,
    });
    this._prepared = false;
    return this;
  }

  /** Change the loop setting before the tween starts. */
  loop(value: boolean | number = true): this {
    const remaining = toLoopsRemaining(value);
    this._initialLoops = remaining;
    this._loopsRemaining = remaining;
    return this;
  }

  onUpdate(fn: (progress: number) => void): this {
    this._onUpdate = fn;
    return this;
  }

  onComplete(fn: () => void): this {
    this._onComplete = fn;
    return this;
  }

  onLoop(fn: () => void): this {
    this._onLoop = fn;
    return this;
  }

  /** Total duration in ms (prepares the sequence if needed). */
  get duration(): number {
    this._prepare();
    return this._duration;
  }

  play(): this {
    if (this._destroyed) return this;

    if (this._completed) {
      this._completed = false;
      this._time = 0;
      this._loopsRemaining = this._initialLoops;
      this._firedCalls.clear();
    }

    this._prepare();
    this._playing = true;
    this._pending = false;
    if (!this._manual) startTicking(this);
    this._renderAt(this._time, true);

    if (!this._manual && this._duration <= 0) this._finish();
    return this;
  }

  pause(): this {
    this._playing = false;
    stopTicking(this);
    return this;
  }

  resume(): this {
    return this.play();
  }

  stop(): this {
    this._playing = false;
    stopTicking(this);
    this._time = 0;
    this._firedCalls.clear();
    this._completed = false;
    return this;
  }

  restart(): this {
    this._time = 0;
    this._completed = false;
    this._loopsRemaining = this._initialLoops;
    this._firedCalls.clear();
    return this.play();
  }

  seek(ms: number): this {
    this._prepare();
    const next = Math.max(0, Math.min(this._duration, ms));
    if (next < this._time) this._firedCalls.clear();
    this._time = next;
    this._renderAt(next, true);
    return this;
  }

  destroy(): this {
    this._destroyed = true;
    this._playing = false;
    this._pending = false;
    stopTicking(this);
    return this;
  }

  /* ------------------------- internal API ------------------------- */

  /** @internal */
  _makeManual(): this {
    this._manual = true;
    this._playing = false;
    this._pending = false;
    this._completed = false;
    this._time = 0;
    this._firedCalls.clear();
    stopTicking(this);
    return this;
  }

  /** @internal */
  _prepare(): void {
    if (this._prepared) return;
    this._prepared = true;

    const simulatedObjects = new WeakMap<object, TweenValues>();
    const simulatedElements = new WeakMap<Element, TweenValues>();

    const readSimulated = (target: TweenTarget, key: string): number => {
      if (isElement(target)) {
        let sim = simulatedElements.get(target);
        if (!sim) {
          sim = {};
          simulatedElements.set(target, sim);
        }
        if (sim[key] !== undefined) return sim[key];
        const current = readElementValue(target, key);
        sim[key] = current;
        return current;
      }

      let sim = simulatedObjects.get(target);
      if (!sim) {
        sim = {};
        simulatedObjects.set(target, sim);
      }
      if (sim[key] !== undefined) return sim[key];
      const raw = (target as Record<string, unknown>)[key];
      const current = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
      sim[key] = current;
      return current;
    };

    const writeSimulated = (target: TweenTarget, props: TweenValues) => {
      let sim: TweenValues | undefined;
      if (isElement(target)) {
        sim = simulatedElements.get(target);
        if (!sim) {
          sim = {};
          simulatedElements.set(target, sim);
        }
      } else {
        sim = simulatedObjects.get(target);
        if (!sim) {
          sim = {};
          simulatedObjects.set(target, sim);
        }
      }
      for (const key in props) sim[key] = props[key];
    };

    const resolved: ResolvedStep[] = [];
    let cursor = 0;

    for (const step of this._steps) {
      const start = cursor;

      if (step.kind === "to" || step.kind === "fromTo") {
        const to = step.to ?? {};
        const explicitFrom = step.from ?? {};
        const resolvedFrom: TweenValues = {};
        const staticFrom: TweenValues = {};

        for (const key in to) {
          resolvedFrom[key] =
            key in explicitFrom ? explicitFrom[key] : readSimulated(step.target, key);
        }
        for (const key in explicitFrom) {
          if (!(key in to)) staticFrom[key] = explicitFrom[key];
        }

        writeSimulated(step.target, resolvedFrom);
        writeSimulated(step.target, staticFrom);
        writeSimulated(step.target, to);

        resolved.push({ ...step, start, resolvedFrom, staticFrom });
        cursor += step.duration;
      } else if (step.kind === "set") {
        writeSimulated(step.target, step.props ?? {});
        resolved.push({ ...step, start });
      } else if (step.kind === "wait") {
        resolved.push({ ...step, start });
        cursor += step.duration;
      } else {
        resolved.push({ ...step, start });
      }
    }

    this._resolved = resolved;
    this._duration = cursor;
  }

  /** @internal */
  _primeManual(): void {
    this._prepare();
    this._time = 0;
    this._manualCompleted = false;
    this._firedCalls.clear();
    this._renderAt(0, false);
  }

  /** @internal */
  _renderManual(localTime: number, fireCalls = true): void {
    this._prepare();
    const clamped = Math.max(0, Math.min(localTime, this._duration));
    if (clamped < this._time) {
      this._firedCalls.clear();
      this._manualCompleted = false;
    }
    this._time = clamped;
    this._renderAt(clamped, fireCalls);

    if (clamped >= this._duration && !this._manualCompleted) {
      this._manualCompleted = true;
      if (fireCalls) this._onComplete?.();
    }
  }

  /** @internal */
  _tick(dt: number): void {
    if (this._destroyed) return;

    if (this._pending) {
      this._pending = false;
      this._prepare();
      this._renderAt(0, true);
      if (this._duration <= 0) this._finish();
      return;
    }

    if (!this._playing || dt <= 0) return;

    this._time += dt;
    if (this._time < this._duration) {
      this._renderAt(this._time, true);
      return;
    }

    if (this._loopsRemaining > 0) {
      if (this._loopsRemaining !== Infinity) this._loopsRemaining -= 1;
      this._time = this._duration > 0 ? this._time % this._duration : 0;
      this._firedCalls.clear();
      this._onLoop?.();
      this._renderAt(this._time, true);
      return;
    }

    this._time = this._duration;
    this._renderAt(this._duration, true);
    this._finish();
  }

  private _renderAt(time: number, fireCalls: boolean): void {
    for (const step of this._resolved) {
      if (time < step.start) continue;

      if (step.kind === "call") {
        if (fireCalls && !this._firedCalls.has(step)) {
          this._firedCalls.add(step);
          step.fn?.();
        }
      } else if (step.kind === "set") {
        if (step.props) applyValues(step.target, step.props);
      } else if (step.kind === "to" || step.kind === "fromTo") {
        this._applyTweenStep(step, time);
      }
    }

    const progress = this._duration > 0 ? clamp01(time / this._duration) : 1;
    this._onUpdate?.(progress);
  }

  private _applyTweenStep(step: ResolvedStep, time: number): void {
    const to = step.to ?? {};
    const from = step.resolvedFrom ?? {};
    const progress =
      step.duration > 0 ? clamp01((time - step.start) / step.duration) : 1;
    const eased = step.ease(progress);

    if (isElement(step.target)) {
      const next: TweenValues = {};
      for (const key in to) {
        const startValue = from[key] ?? 0;
        next[key] = startValue + (to[key] - startValue) * eased;
      }
      if (step.staticFrom) {
        for (const key in step.staticFrom) next[key] = step.staticFrom[key];
      }
      writeElementProps(step.target, next);
      return;
    }

    const record = step.target as Record<string, unknown>;
    for (const key in to) {
      const startValue = from[key] ?? 0;
      record[key] = startValue + (to[key] - startValue) * eased;
    }
  }

  private _finish(): void {
    this._playing = false;
    this._pending = false;
    this._completed = true;
    stopTicking(this);
    this._onComplete?.();
  }
}

export const tween = (target: TweenTarget, options: TweenOptions = {}) =>
  new Tween(target, options);

/* -------------------------------------------------------------------------- */
/*  Timeline                                                                  */
/* -------------------------------------------------------------------------- */

export interface TimelineOptions {
  paused?: boolean;
  loop?: boolean | number;
  onUpdate?: (progress: number) => void;
  onComplete?: () => void;
  onLoop?: () => void;
}

type TimelineEntry = { tween: Tween; at: number };

export class Timeline {
  private _entries: TimelineEntry[] = [];
  private _duration = 0;
  private _time = 0;
  private _prepared = false;
  private _playing = false;
  private _pending = false;
  private _completed = false;
  private _destroyed = false;
  private readonly _initialLoops: number;
  private _loopsRemaining: number;
  private _onUpdate?: (progress: number) => void;
  private _onComplete?: () => void;
  private _onLoop?: () => void;

  constructor(options: TimelineOptions = {}) {
    this._initialLoops = toLoopsRemaining(options.loop);
    this._loopsRemaining = this._initialLoops;
    this._onUpdate = options.onUpdate;
    this._onComplete = options.onComplete;
    this._onLoop = options.onLoop;

    if (options.paused !== true) {
      this._playing = true;
      this._pending = true;
      startTicking(this);
    }
  }

  /** Add a tween starting at `at` ms into the timeline. */
  add(tweenInstance: Tween, at = 0): this {
    tweenInstance._makeManual();
    this._entries.push({ tween: tweenInstance, at: Math.max(0, at) });
    this._prepared = false;
    if (this._playing && !this._pending) this._prepare();
    return this;
  }

  onUpdate(fn: (progress: number) => void): this {
    this._onUpdate = fn;
    return this;
  }

  onComplete(fn: () => void): this {
    this._onComplete = fn;
    return this;
  }

  onLoop(fn: () => void): this {
    this._onLoop = fn;
    return this;
  }

  get duration(): number {
    this._prepare();
    return this._duration;
  }

  play(): this {
    if (this._destroyed) return this;

    if (this._completed) {
      this._completed = false;
      this._time = 0;
      this._loopsRemaining = this._initialLoops;
      for (const entry of this._entries) entry.tween._primeManual();
    }

    this._prepare();
    this._playing = true;
    this._pending = false;
    startTicking(this);
    this._renderAt(this._time, true);

    if (this._duration <= 0) this._finish();
    return this;
  }

  pause(): this {
    this._playing = false;
    stopTicking(this);
    return this;
  }

  resume(): this {
    return this.play();
  }

  stop(): this {
    this._playing = false;
    stopTicking(this);
    this._time = 0;
    this._completed = false;
    return this;
  }

  restart(): this {
    this._time = 0;
    this._completed = false;
    this._loopsRemaining = this._initialLoops;
    for (const entry of this._entries) entry.tween._primeManual();
    return this.play();
  }

  seek(ms: number): this {
    this._prepare();
    const next = Math.max(0, Math.min(this._duration, ms));
    if (next < this._time) {
      for (const entry of this._entries) entry.tween._primeManual();
    }
    this._time = next;
    this._renderAt(next, true);
    return this;
  }

  destroy(): this {
    this._destroyed = true;
    this._playing = false;
    this._pending = false;
    stopTicking(this);
    for (const entry of this._entries) entry.tween.destroy();
    return this;
  }

  /* ------------------------- internal API ------------------------- */

  /** @internal */
  _prepare(): void {
    if (this._prepared) return;
    this._prepared = true;

    this._entries.sort((a, b) => a.at - b.at);
    this._duration = 0;
    for (const entry of this._entries) {
      entry.tween._prepare();
      entry.tween._primeManual();
      this._duration = Math.max(this._duration, entry.at + entry.tween.duration);
    }
  }

  /** @internal */
  _tick(dt: number): void {
    if (this._destroyed) return;

    if (this._pending) {
      this._pending = false;
      this._prepare();
      this._renderAt(0, true);
      if (this._duration <= 0) this._finish();
      return;
    }

    if (!this._playing || dt <= 0) return;

    this._time += dt;
    if (this._time < this._duration) {
      this._renderAt(this._time, true);
      return;
    }

    if (this._loopsRemaining > 0) {
      if (this._loopsRemaining !== Infinity) this._loopsRemaining -= 1;
      this._time = this._duration > 0 ? this._time % this._duration : 0;
      for (const entry of this._entries) entry.tween._primeManual();
      this._onLoop?.();
      this._renderAt(this._time, true);
      return;
    }

    this._time = this._duration;
    this._renderAt(this._duration, true);
    this._finish();
  }

  private _renderAt(time: number, fireCalls: boolean): void {
    for (const entry of this._entries) {
      if (time < entry.at) continue;
      entry.tween._renderManual(time - entry.at, fireCalls);
    }

    const progress = this._duration > 0 ? clamp01(time / this._duration) : 1;
    this._onUpdate?.(progress);
  }

  private _finish(): void {
    this._playing = false;
    this._pending = false;
    this._completed = true;
    stopTicking(this);
    this._onComplete?.();
  }
}

export const timeline = (options: TimelineOptions = {}) => new Timeline(options);
