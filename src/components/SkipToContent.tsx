import type { MouseEvent } from "react";
import { useCallback } from "react";

/**
 * Keyboard users can jump straight past the header/navigation into the page's
 * main content. Targets the first <main> element so it works on every route
 * without adding ids to each layout.
 */
const SkipToContent = () => {
  const handleClick = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const main = document.querySelector<HTMLElement>("main");
    if (!main) return;
    if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: "start" });
  }, []);

  return (
    <a
      href="#main-content"
      onClick={handleClick}
      className="sr-only z-[100] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
    >
      تخطَّ إلى المحتوى الرئيسي
    </a>
  );
};

export default SkipToContent;
