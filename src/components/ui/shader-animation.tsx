import { useEffect, useRef } from "react";
import {
  Camera,
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

type ShaderPalette = readonly [string, string, string];

export interface ShaderAnimationProps {
  /** Extra classes for the canvas host, which always fills its parent. */
  className?: string;
  /** Three line colours layered by the shader (any CSS hex colour). */
  colors?: ShaderPalette;
  /** Overall brightness of the lines, from 0 to 1. */
  opacity?: number;
  /** Animation speed multiplier (1 = the original pace). */
  speed?: number;
}

/** Rawasikh palette: gilded gold, royal blue, warm cream. */
const DEFAULT_COLORS: ShaderPalette = ["#F6B73C", "#4F8DFF", "#FFE7B0"];
const MAX_PIXEL_RATIO = 2;
/** The original loop advanced 0.05 per frame, i.e. 3 units per second at 60 fps. */
const TIME_PER_SECOND = 3;

const VERTEX_SHADER = `
  void main() {
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 resolution;
  uniform float time;
  uniform vec3 colorA;
  uniform vec3 colorB;
  uniform vec3 colorC;
  uniform float lineOpacity;

  const vec3 INK = vec3(0.043, 0.106, 0.196);
  const vec3 INK_LIGHT = vec3(0.084, 0.165, 0.296);
  const float RING_GAIN = 0.16;
  const float HALO_WIDTH = 0.12;
  const float CORE_WIDTH = 0.035;

  const float PI = 3.14159265;

  void main(void) {
    vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);
    float t = time * 0.05;
    float dist = length(uv);

    // Smooth flowing warp instead of the hard saw-tooth mod, so the ribbons
    // glide without sharp diagonal seams.
    float drift = 0.1 + 0.085 * sin((uv.x + uv.y) * 31.4159);

    float halo = HALO_WIDTH * HALO_WIDTH;
    float core = CORE_WIDTH * CORE_WIDTH;

    vec3 color = vec3(0.0);
    for (int j = 0; j < 3; j++) {
      float ring = 0.0;
      for (int i = 0; i < 3; i++) {
        // Staggered phases keep soft bands drifting through the panel at all
        // times instead of leaving silent gaps between sweeps.
        float phase = fract(t * 0.75 - 0.31 * float(j) - 0.17 * float(i));
        float d = phase * 3.1 - dist + drift;
        // Feathered Gaussian bands (broad halo + soft core) replace the
        // razor-thin 1/x lines for a silkier glow.
        float soft = exp(-(d * d) / halo) + 0.4 * exp(-(d * d) / core);
        // Bands bloom gently from the centre and dissolve before wrapping.
        float fade = sin(phase * PI);
        fade *= fade;
        ring += fade * (0.75 + 0.25 * float(i)) * soft;
      }
      vec3 tint = j == 0 ? colorA : (j == 1 ? colorB : colorC);
      color += ring * tint;
    }

    // Fade the ribbons gently toward the far edges.
    color *= 1.0 - smoothstep(0.9, 3.4, dist);

    // Dark ink backdrop echoing the brand panel gradient (top-right blooms lighter).
    float lightMix = clamp(uv.x * 0.32 - uv.y * 0.28 + 0.5, 0.0, 1.0);
    vec3 base = mix(INK, INK_LIGHT, lightMix * 0.85);

    // Soft-clip the rings so their tint survives instead of clipping to white.
    vec3 glow = color * lineOpacity * RING_GAIN;
    glow = glow / (1.0 + glow);

    gl_FragColor = vec4(base + glow, 1.0);
  }
`;

const parseHexColor = (value: string): Vector3 => {
  const raw = value.trim().replace(/^#/, "");
  const hex =
    raw.length === 3
      ? raw
          .split("")
          .map((part) => part + part)
          .join("")
      : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return new Vector3(1, 1, 1);
  return new Vector3(
    parseInt(hex.slice(0, 2), 16) / 255,
    parseInt(hex.slice(2, 4), 16) / 255,
    parseInt(hex.slice(4, 6), 16) / 255,
  );
};

/**
 * Ambient WebGL shader made of slow concentric light rings.
 * Designed as a decorative background for dark ink surfaces: it renders a
 * transparent canvas with additive lines, adapts its colour to the brand,
 * pauses off-screen, and draws a single static frame under reduced motion.
 */
export function ShaderAnimation({
  className,
  colors = DEFAULT_COLORS,
  opacity = 1,
  speed = 1,
}: ShaderAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const refreshRef = useRef<(() => void) | null>(null);
  const settingsRef = useRef({ colors, opacity, speed, reducedMotion });
  settingsRef.current = { colors, opacity, speed, reducedMotion };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      // WebGL unavailable — the host surface's CSS background is the fallback.
      return;
    }

    const pixelRatio = () => Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

    renderer.setPixelRatio(pixelRatio());
    renderer.setClearColor(0x0b1b32, 1);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const camera = new Camera();
    camera.position.z = 1;

    const scene = new Scene();
    const geometry = new PlaneGeometry(2, 2);
    const uniforms = {
      time: { value: 1.0 },
      resolution: { value: new Vector2(1, 1) },
      colorA: { value: new Vector3(1, 1, 1) },
      colorB: { value: new Vector3(1, 1, 1) },
      colorC: { value: new Vector3(1, 1, 1) },
      lineOpacity: { value: 1 },
    };

    const material = new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });

    const mesh = new Mesh(geometry, material);
    scene.add(mesh);

    const syncLook = () => {
      const look = settingsRef.current;
      uniforms.colorA.value.copy(parseHexColor(look.colors[0]));
      uniforms.colorB.value.copy(parseHexColor(look.colors[1]));
      uniforms.colorC.value.copy(parseHexColor(look.colors[2]));
      uniforms.lineOpacity.value = look.opacity;
    };

    syncLook();

    const renderFrame = () => {
      renderer.render(scene, camera);
    };

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(pixelRatio());
      renderer.setSize(width, height, false);
      uniforms.resolution.value.set(renderer.domElement.width, renderer.domElement.height);
      renderFrame();
    };

    resize();

    let frameId = 0;
    let previousTime = 0;
    let inView = true;
    let disposed = false;

    const stop = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
    };

    const animate = (now: number) => {
      frameId = 0;
      if (disposed || settingsRef.current.reducedMotion) return;

      const delta = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0;
      previousTime = now;
      uniforms.time.value += delta * TIME_PER_SECOND * settingsRef.current.speed;
      renderFrame();

      if (inView && !document.hidden) {
        frameId = requestAnimationFrame(animate);
      }
    };

    const syncPlayback = () => {
      if (settingsRef.current.reducedMotion) {
        stop();
        previousTime = 0;
        uniforms.time.value = 1.6; // A composed static frame.
        renderFrame();
        return;
      }

      if (!inView || document.hidden) {
        stop();
        previousTime = 0;
        return;
      }

      if (!frameId) {
        previousTime = 0;
        frameId = requestAnimationFrame(animate);
      }
    };

    refreshRef.current = () => {
      syncLook();
      syncPlayback();
      renderFrame();
    };

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              inView = entry.isIntersecting;
              syncPlayback();
            },
            { rootMargin: "80px" },
          )
        : null;
    intersectionObserver?.observe(container);

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(container);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", syncPlayback);

    syncPlayback();

    return () => {
      disposed = true;
      stop();
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", syncPlayback);
      refreshRef.current = null;
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, []);

  useEffect(() => {
    refreshRef.current?.();
  }, [colors, opacity, reducedMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn("pointer-events-none relative h-full w-full overflow-hidden", className)}
    />
  );
}

export default ShaderAnimation;
