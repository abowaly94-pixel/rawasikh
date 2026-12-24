import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronsLeftRight, MoveHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";
import "./BeforeAfterSlider.css";

interface DocCopy {
  university: string;
  faculty: string;
  title: string;
  author: string;
  year: string;
  abstractLabel: string;
  abstract: string;
  h1: string;
  p1: string;
  h2: string;
  li1: string;
  li2: string;
  quote: string;
  cite: string;
  page: string;
  messyNote: string;
  stampDraft: string;
  stampReady: string;
}

const DocumentMock = ({ variant, doc }: { variant: "before" | "after"; doc: DocCopy }) => (
  <article
    className={cn("ba-doc", variant === "before" ? "ba-doc--messy" : "ba-doc--clean")}
    aria-hidden="true"
  >
    <header className="ba-doc-head">
      <p className="ba-doc-uni">{doc.university}</p>
      <p className="ba-doc-fac">{doc.faculty}</p>
    </header>

    <h3 className="ba-doc-title">{doc.title}</h3>
    <p className="ba-doc-author">
      {doc.author} · {doc.year}
    </p>

    <section className="ba-doc-abstract">
      <b>{doc.abstractLabel}</b>
      <p>{doc.abstract}</p>
    </section>

    <h4>{doc.h1}</h4>
    <p className="ba-doc-para">{doc.p1}</p>

    <h4>{doc.h2}</h4>
    <ul>
      <li>{doc.li1}</li>
      <li>{doc.li2}</li>
    </ul>

    <blockquote>
      {doc.quote} <cite>{doc.cite}</cite>
    </blockquote>

    <footer className="ba-doc-foot">
      <span>{doc.page}</span>
    </footer>

    <span className="ba-stamp">{variant === "before" ? doc.stampDraft : doc.stampReady}</span>
    {variant === "before" && <span className="ba-messy-note">{doc.messyNote}</span>}
  </article>
);

/**
 * Before/after comparison of an unformatted vs. formatted research paper.
 * Pointer dragging works anywhere on the stage; the handle is a real slider
 * (role="slider") with arrow-key support. Position is stored as a percentage
 * from the reading edge, so the control behaves identically in RTL and LTR.
 */
const BeforeAfterSlider = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === "rtl";
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [pos, setPos] = useState(58);

  const doc = t("beforeAfter.doc", { returnObjects: true }) as DocCopy;

  const clamp = (value: number) => Math.max(0, Math.min(100, value));

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width === 0) return;
      const ratio = isRtl
        ? (rect.right - clientX) / rect.width
        : (clientX - rect.left) / rect.width;
      setPos(clamp(ratio * 100));
    },
    [isRtl, setPos],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(event.clientX);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 10 : 4;
    // In RTL the reading edge is on the right, so Right decreases `pos`.
    const horizontal = isRtl ? -1 : 1;
    let next: number | null = null;
    switch (event.key) {
      case "ArrowRight":
        next = pos + step * horizontal;
        break;
      case "ArrowLeft":
        next = pos - step * horizontal;
        break;
      case "ArrowUp":
        next = pos + step;
        break;
      case "ArrowDown":
        next = pos - step;
        break;
      case "PageUp":
        next = pos + 12;
        break;
      case "PageDown":
        next = pos - 12;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = 100;
        break;
      default:
        return;
    }
    event.preventDefault();
    setPos(clamp(next));
  };

  const handleLeft = isRtl ? 100 - pos : pos;
  const clipPath = isRtl
    ? `inset(0 0 0 ${100 - pos}%)`
    : `inset(0 ${100 - pos}% 0 0)`;
  const beforeLabel = t("beforeAfter.before");
  const afterLabel = t("beforeAfter.after");

  return (
    <div className="ba" dir={isRtl ? "rtl" : "ltr"}>
      <div
        ref={stageRef}
        className="ba-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => {
          draggingRef.current = false;
        }}
      >
        {/* After (formatted) sits underneath the whole stage */}
        <div className="ba-layer ba-layer--after">
          <DocumentMock variant="after" doc={doc} />
        </div>

        {/* Before (messy) is clipped to the reading-start side */}
        <div className="ba-layer ba-layer--before" style={{ clipPath }}>
          <DocumentMock variant="before" doc={doc} />
        </div>

        <span className="ba-tag ba-tag--before">{beforeLabel}</span>
        <span className="ba-tag ba-tag--after">{afterLabel}</span>

        <div className="ba-divider" style={{ left: `${handleLeft}%` }} aria-hidden="true">
          <span className="ba-divider-line" />
        </div>

        <div className="ba-handle-wrap" style={{ left: `${handleLeft}%` }}>
          <button
            type="button"
            className="ba-handle"
            role="slider"
            aria-label={t("beforeAfter.rangeLabel")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pos)}
            aria-valuetext={`${beforeLabel} ${Math.round(pos)}% · ${afterLabel} ${Math.round(
              100 - pos,
            )}%`}
            onKeyDown={handleKeyDown}
          >
            <ChevronsLeftRight className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      <p className="ba-hint">
        <MoveHorizontal className="h-4 w-4 text-gold" aria-hidden />
        {t("beforeAfter.hint")}
      </p>
    </div>
  );
};

export default BeforeAfterSlider;
