import { useMemo, useState } from "react";
import { PlayCircle } from "lucide-react";

import { cn } from "@/lib/utils";

interface VideoPreviewProps {
  /** Embed/watch URL. YouTube links get a poster facade; other embeds render directly. */
  url: string;
  title: string;
  /** Localised "watch" label shown on the poster. */
  watchLabel: string;
  className?: string;
}

const youTubeIdFrom = (url: string) =>
  url.match(
    /(?:youtube\.com\/(?:embed\/|watch\?v=|shorts\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  )?.[1] ?? null;

/**
 * Click-to-play video facade shared by the homepage and inner pages.
 * YouTube embeds show their poster first — no player scripts or cookies load
 * until the visitor presses play — while other providers fall back to a plain
 * iframe so the component stays a drop-in replacement for any embed URL.
 */
const VideoPreview = ({ url, title, watchLabel, className }: VideoPreviewProps) => {
  const [started, setStarted] = useState(false);
  const videoId = useMemo(() => youTubeIdFrom(url), [url]);
  const poster = videoId ? `https://i.ytimg.com/vi/${videoId}/sddefault.jpg` : null;

  if (!videoId || !poster) {
    return (
      <div className={cn("relative aspect-video", className)}>
        <iframe
          src={url}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div className={cn("relative aspect-video", className)}>
      {!started ? (
        <button
          type="button"
          onClick={() => setStarted(true)}
          aria-label={watchLabel}
          className="group relative block h-full w-full cursor-pointer"
        >
          <img
            src={poster}
            alt=""
            loading="lazy"
            decoding="async"
            onError={(event) => {
              const img = event.currentTarget;
              if (!img.dataset.fallback) {
                img.dataset.fallback = "1";
                img.src = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
              }
            }}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
          <span
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/15 to-ink/10"
            aria-hidden
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-primary shadow-xl ring-4 ring-white/25 transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20">
              <PlayCircle className="h-9 w-9 sm:h-11 sm:w-11" strokeWidth={1.5} aria-hidden />
            </span>
          </span>
          <span className="pointer-events-none absolute bottom-4 start-4 inline-flex items-center gap-1.5 rounded-full bg-ink/65 px-3 py-1.5 text-[11.5px] font-semibold text-white backdrop-blur">
            <PlayCircle className="h-3.5 w-3.5 text-gold" aria-hidden />
            {watchLabel}
          </span>
        </button>
      ) : (
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
          loading="eager"
        />
      )}
    </div>
  );
};

export default VideoPreview;
