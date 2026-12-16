import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ExternalLink, Newspaper, PlayCircle } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import FisheyeCarousel from "@/components/site/FisheyeCarousel";
import VideoEmbed from "@/components/VideoEmbed";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getVideoEmbed } from "@/lib/videoEmbed";

const dateLocaleFor = (lang: string) => {
  const code = lang?.split("-")[0] || "ar";
  return { ar: "ar-EG", en: "en-US", fr: "fr-FR", ur: "ur-PK" }[code] || "ar-EG";
};

const getYouTubeId = (url: string): string | null => {
  const match = url.match(
    /(?:youtube\.com\/(?:shorts\/|[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/,
  );
  return match ? match[1] : null;
};

type YouTubeThumbStep = {
  src: string;
  /** Run pillarbox detection on load and crop the baked-in side bars. */
  detectPillarbox: boolean;
};

/**
 * Ordered thumbnail sources for a YouTube video.
 * Shorts get YouTube's portrait "original aspect ratio" thumbnail first —
 * their 16:9 `maxresdefault` is the vertical frame pillarboxed with black
 * bars. Everything else falls back to `maxresdefault` → `hqdefault`.
 */
const getYouTubeThumbSteps = (url: string): YouTubeThumbStep[] => {
  const id = getYouTubeId(url);
  if (!id) return [];
  const yt = (name: string) => `https://i.ytimg.com/vi/${id}/${name}.jpg`;
  if (/\/shorts\//.test(url)) {
    return [
      { src: yt("oar2"), detectPillarbox: false },
      { src: yt("maxresdefault"), detectPillarbox: true },
      { src: yt("hqdefault"), detectPillarbox: true },
    ];
  }
  return [
    { src: yt("maxresdefault"), detectPillarbox: true },
    { src: yt("hqdefault"), detectPillarbox: true },
  ];
};

const PILLARBOX_SAMPLE_W = 96;
const PILLARBOX_SAMPLE_H = 54;

type MediaCrop = { left: number; width: number };

/**
 * Detect black pillarbox bars baked into a 16:9 YouTube thumbnail (vertical
 * videos uploaded as regular videos). Returns the crop needed to make the
 * actual content fill the card width, or null when the image is full-bleed.
 * YouTube's image CDN sends `Access-Control-Allow-Origin: *`, so the sampled
 * canvas is readable.
 */
const detectPillarboxCrop = (img: HTMLImageElement): MediaCrop | null => {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = PILLARBOX_SAMPLE_W;
    canvas.height = PILLARBOX_SAMPLE_H;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, PILLARBOX_SAMPLE_W, PILLARBOX_SAMPLE_H);
    const { data } = ctx.getImageData(0, 0, PILLARBOX_SAMPLE_W, PILLARBOX_SAMPLE_H);

    const colIsContent = (x: number) => {
      for (let y = 0; y < PILLARBOX_SAMPLE_H; y += 1) {
        const i = (y * PILLARBOX_SAMPLE_W + x) * 4;
        if (data[i] + data[i + 1] + data[i + 2] > 42) return true;
      }
      return false;
    };

    let start = 0;
    while (start < PILLARBOX_SAMPLE_W && !colIsContent(start)) start += 1;
    let end = PILLARBOX_SAMPLE_W - 1;
    while (end >= start && !colIsContent(end)) end -= 1;
    if (start >= end) return null;

    const contentW = end - start + 1;
    const contentFrac = contentW / PILLARBOX_SAMPLE_W;
    const leftBarFrac = start / PILLARBOX_SAMPLE_W;
    const rightBarFrac = (PILLARBOX_SAMPLE_W - 1 - end) / PILLARBOX_SAMPLE_W;

    const pillarboxed = contentFrac <= 0.82 && leftBarFrac >= 0.03 && rightBarFrac >= 0.03;
    const centered = Math.abs(leftBarFrac - rightBarFrac) <= 0.08;
    if (!pillarboxed || !centered) return null;

    return {
      left: -(start / contentW) * 100,
      width: (PILLARBOX_SAMPLE_W / contentW) * 100,
    };
  } catch {
    // Canvas unavailable or tainted — keep the plain thumbnail.
    return null;
  }
};

const MediaPlaceholder = ({ isVideo }: { isVideo: boolean }) => (
  <div className="flex h-full w-full items-center justify-center text-primary/35">
    {isVideo ? (
      <PlayCircle className="h-10 w-10" aria-hidden />
    ) : (
      <Newspaper className="h-10 w-10" aria-hidden />
    )}
  </div>
);

const NewsCardMedia = ({
  item,
  isVideo,
  ytSteps,
  isDirectVideo,
}: {
  item: NewsItem;
  isVideo: boolean;
  ytSteps: YouTubeThumbStep[];
  isDirectVideo: boolean;
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [crop, setCrop] = useState<MediaCrop | null>(null);
  const [failed, setFailed] = useState(false);

  const advance = () => {
    setCrop(null);
    if (stepIndex + 1 < ytSteps.length) setStepIndex(stepIndex + 1);
    else setFailed(true);
  };

  const ytStep = !failed ? ytSteps[stepIndex] : undefined;
  if (ytStep) {
    return (
      <img
        key={ytStep.src}
        src={ytStep.src}
        alt=""
        aria-hidden
        loading="lazy"
        decoding="async"
        draggable={false}
        crossOrigin={ytStep.detectPillarbox ? "anonymous" : undefined}
        onError={advance}
        onLoad={(event) => {
          const image = event.currentTarget;
          // YouTube serves a 120x90 placeholder when the variant is missing.
          if (image.naturalWidth <= 120) {
            advance();
            return;
          }
          if (ytStep.detectPillarbox) setCrop(detectPillarboxCrop(image));
        }}
        className={
          crop ? "absolute top-0 max-w-none object-cover" : "relative h-full w-full object-cover"
        }
        style={
          crop
            ? {
                left: `${crop.left.toFixed(2)}%`,
                width: `${crop.width.toFixed(2)}%`,
                height: "100%",
                objectPosition: "50% 38%",
              }
            : undefined
        }
      />
    );
  }

  if (item.image_url) {
    return (
      <img
        src={item.image_url}
        alt=""
        aria-hidden
        loading="lazy"
        decoding="async"
        draggable={false}
        className="relative h-full w-full object-cover"
      />
    );
  }

  if (isDirectVideo) {
    return (
      <video
        src={`${item.video_url}#t=0.5`}
        preload="metadata"
        muted
        playsInline
        className="pointer-events-none h-full w-full object-cover"
      />
    );
  }

  return <MediaPlaceholder isVideo={isVideo} />;
};

type NewsItem = {
  id: string;
  title: string;
  description?: string | null;
  content_type: "news" | "video";
  image_url?: string | null;
  video_url?: string | null;
  link_url?: string | null;
  is_featured?: boolean | null;
  published_at: string;
};

const NewsUpdatesSection = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === "rtl";
  const reducedMotion = usePrefersReducedMotion();
  const [selected, setSelected] = useState<NewsItem | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const { data: items, isLoading } = useQuery({
    queryKey: ["news-updates-public"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("news_updates")
        .select("*")
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("published_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data as NewsItem[]).filter((item) => {
        if (item.content_type !== "video") return true;
        // Google Drive course links can't play inside the video dialog, so
        // keep those cards (and any other unplayable video) out of the list.
        const provider = getVideoEmbed(item.video_url || item.link_url)?.provider;
        return Boolean(provider) && provider !== "gdrive";
      });
    },
  });

  if (isLoading || !items || items.length === 0) return null;

  const openPreview = (item: NewsItem) => {
    const videoSrc = item.video_url || item.link_url;
    if (item.content_type === "video" && videoSrc) {
      setSelected(item);
    } else if (item.link_url) {
      window.open(item.link_url, "_blank", "noopener,noreferrer");
    }
  };

  const selectedPreview = selected ? getVideoEmbed(selected.video_url || selected.link_url) : null;
  const selectedProvider = selectedPreview?.provider ?? null;
  const selectedIsShort = !!selectedPreview?.isShort;
  const openLabelKey =
    selectedProvider === "youtube"
      ? "newsSection.openYouTube"
      : selectedProvider === "facebook"
        ? "newsSection.openFacebook"
        : "newsSection.openExternal";

  return (
    <section className="section-y overflow-hidden border-y border-border/70 bg-paper">
      <div className="shell">
        <h2 className="sr-only">
          {t("newsSection.title")}
          {t("newsSection.titleHighlight")}
        </h2>
        <p className="text-start text-[13px] leading-7 text-muted-foreground sm:text-[15px]">
          {t("newsSection.description")}
        </p>
      </div>

      <div className="mt-6 sm:mt-10">
        <FisheyeCarousel
          items={items}
          getKey={(item) => item.id}
          isRtl={isRtl}
          reducedMotion={reducedMotion}
          paused={!!selected}
          ariaLabel={t("newsSection.badge")}
          prevLabel={t("quizPage.previous")}
          nextLabel={t("quizPage.next")}
          renderItem={(item) => {
            const isVideo = item.content_type === "video";
            const ytSteps = isVideo && item.video_url ? getYouTubeThumbSteps(item.video_url) : [];
            const isDirectVideo =
              isVideo && Boolean(item.video_url) && !item.image_url && ytSteps.length === 0;
            const hasMedia = ytSteps.length > 0 || Boolean(item.image_url) || isDirectVideo;
            const hasTarget = isVideo
              ? Boolean(item.video_url || item.link_url)
              : Boolean(item.link_url);

            return (
              <article className="fc-card-inner group flex h-full w-full flex-col overflow-hidden rounded-[24px] border border-border/70 bg-card shadow-[0_22px_50px_-30px_rgba(11,27,51,0.45)]">
                <div style={{ height: "55%" }} className="w-full flex-none px-2.5 pt-2.5">
                  <button
                    type="button"
                    onClick={() => openPreview(item)}
                    disabled={!hasTarget}
                    aria-label={`${isVideo ? t("newsSection.watch") : t("newsSection.readMore")}: ${item.title}`}
                    className={`relative block h-full w-full overflow-hidden rounded-[17px] text-start disabled:cursor-default ${
                      hasTarget ? "cursor-pointer" : ""
                    } ${isVideo ? "bg-zinc-950" : "bg-brand-soft/70"}`}
                  >
                    <NewsCardMedia
                      item={item}
                      isVideo={isVideo}
                      ytSteps={ytSteps}
                      isDirectVideo={isDirectVideo}
                    />

                    {isVideo && hasMedia && (
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <PlayCircle
                          className="h-12 w-12 text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-110 sm:h-14 sm:w-14"
                          strokeWidth={1.5}
                          aria-hidden
                        />
                      </span>
                    )}
                  </button>
                </div>

                <div className="flex min-h-0 flex-1 flex-col items-center px-2.5 pb-3 pt-2.5 text-center sm:px-3">
                  <div className="mb-1.5 flex items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-primary">
                      {isVideo ? (
                        <PlayCircle className="h-3 w-3" aria-hidden />
                      ) : (
                        <Newspaper className="h-3 w-3" aria-hidden />
                      )}
                      {isVideo ? t("newsSection.video") : t("newsSection.news")}
                    </span>
                    <span className="text-[11.5px] text-muted-foreground nums">
                      {new Date(item.published_at).toLocaleDateString(
                        dateLocaleFor(i18n.language),
                      )}
                    </span>
                  </div>

                  <h3 className="line-clamp-2 text-[14px] font-bold leading-[1.55] text-foreground transition-colors group-hover:text-primary sm:text-[15.5px]">
                    {item.title}
                  </h3>

                  {!isVideo && item.description && (
                    <p className="mt-1.5 line-clamp-2 text-[12px] leading-[1.65] text-muted-foreground">
                      {item.description}
                    </p>
                  )}

                  {hasTarget && (
                    <button
                      type="button"
                      onClick={() => openPreview(item)}
                      className="mt-auto inline-flex items-center gap-1 self-start pt-2 text-[12.5px] font-semibold text-primary hover:underline"
                    >
                      {isVideo ? t("newsSection.watch") : t("newsSection.readMore")}
                      {isVideo ? (
                        <PlayCircle className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          }}
        />
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent
          ref={dialogRef}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
          onOpenAutoFocus={(event) => {
            // Focus the close button instead of letting the YouTube iframe
            // grab initial focus, so Escape closes the dialog immediately.
            event.preventDefault();
            dialogRef.current
              ?.querySelector<HTMLElement>('button[aria-label="إغلاق"]')
              ?.focus();
          }}
          className={
            selectedIsShort
              ? "w-[calc(100vw-1.5rem)] max-w-[420px] sm:max-w-[440px] max-h-[92dvh] overflow-hidden rounded-[24px] border border-white/10 bg-zinc-950 p-0 text-white shadow-2xl shadow-black/60 gap-0 !bg-zinc-950"
              : "w-[calc(100vw-1.5rem)] max-w-3xl sm:max-w-4xl max-h-[92dvh] overflow-hidden rounded-[24px] border border-white/10 bg-zinc-950 p-0 text-white shadow-2xl shadow-black/60 gap-0 !bg-zinc-950"
          }
        >
          {selected && (
            <div className="flex max-h-[92dvh] flex-col overflow-y-auto">
              {/* Header — leaves room for the close button (end side) */}
              <DialogHeader className="shrink-0 pb-3 pe-14 pt-5 ps-5 text-start sm:pt-6 sm:ps-6">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white ring-1 ring-white/10">
                    <PlayCircle className="h-3.5 w-3.5" aria-hidden />
                    {t("newsSection.video")}
                  </span>
                  <span className="ms-auto text-[11.5px] text-white/50 nums sm:ms-0">
                    {new Date(selected.published_at).toLocaleDateString(
                      dateLocaleFor(i18n.language),
                    )}
                  </span>
                </div>
                <DialogTitle className="mt-3 line-clamp-2 text-[16px] font-bold leading-8 text-white">
                  {selected.title}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  {selected.description || selected.title}
                </DialogDescription>
              </DialogHeader>

              {/* Video — flush frame with rounded inset */}
              <div className="shrink-0 px-3 sm:px-4">
                <div
                  className={`overflow-hidden rounded-2xl bg-black ring-1 ring-white/10 ${
                    selectedIsShort ? "mx-auto w-fit" : ""
                  }`}
                >
                  <VideoEmbed
                    key={selected.id}
                    url={selected.video_url || selected.link_url}
                    title={selected.title}
                    autoplay
                    className={
                      selectedIsShort
                        ? "!w-auto h-[min(calc(92dvh-13rem),620px)] rounded-none"
                        : "rounded-none"
                    }
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white/[0.04] px-5 py-3.5 sm:px-6">
                <span className="text-[11.5px] text-white/50 nums">
                  {new Date(selected.published_at).toLocaleDateString(
                    dateLocaleFor(i18n.language),
                    { year: "numeric", month: "long", day: "numeric" },
                  )}
                </span>
                {(selected.video_url || selected.link_url) && (
                  <a
                    href={selected.video_url || selected.link_url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[12px] font-bold text-zinc-900 shadow-sm transition hover:bg-zinc-100"
                  >
                    {t(openLabelKey)}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default NewsUpdatesSection;
