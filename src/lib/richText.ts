/**
 * Small rich-text helpers for the dashboard editors.
 *
 * Descriptions are stored as HTML (what the editor emits). Older records were
 * plain text, so every read path normalises them: plain text is converted to
 * paragraphs/lists, and HTML is sanitised against a strict allow-list before it
 * is rendered with dangerouslySetInnerHTML.
 */

const RICH_TEXT_TAG =
  /<(?:p|div|br|ul|ol|li|h[1-6]|strong|b|em|i|u|s|strike|blockquote|a|span)\b[^>]*>/i;

const ALLOWED_TAGS = new Set([
  "P",
  "DIV",
  "BR",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "S",
  "STRIKE",
  "UL",
  "OL",
  "LI",
  "BLOCKQUOTE",
  "A",
  "SPAN",
]);

const REMOVE_SELECTOR = [
  "script",
  "style",
  "noscript",
  "iframe",
  "object",
  "embed",
  "link",
  "meta",
  "base",
  "form",
  "input",
  "button",
  "textarea",
  "select",
  "option",
  "img",
  "svg",
  "math",
  "video",
  "audio",
  "source",
  "track",
  "canvas",
  "template",
].join(",");

const STYLE_VALIDATORS: Record<string, RegExp> = {
  "text-align": /^(start|end|left|right|center|justify)$/i,
  direction: /^(rtl|ltr)$/i,
  "font-weight": /^(normal|bold|bolder|lighter|[1-9]00)$/i,
  "font-style": /^(normal|italic|oblique)$/i,
  "text-decoration": /^(none|underline|line-through|overline)(\s+(underline|line-through|overline))*$/i,
  color: /^(#[0-9a-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\)|[a-z]+)$/i,
  "background-color": /^(#[0-9a-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\)|transparent|[a-z]+)$/i,
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** True when the value already contains markup the editor understands. */
export function isRichTextHtml(value?: string | null): boolean {
  return Boolean(value && RICH_TEXT_TAG.test(value));
}

/** Convert legacy plain text into paragraphs, bullet lists and numbered lists. */
export function plainTextToHtml(value?: string | null): string {
  const lines = String(value || "").replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let list: "ul" | "ol" | null = null;

  const closeList = () => {
    if (!list) return;
    out.push(`</${list}>`);
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      closeList();
      continue;
    }

    const bullet = line.match(/^[-–—•*●▪◦]\s+(.+)$/);
    if (bullet) {
      if (list !== "ul") {
        closeList();
        out.push("<ul>");
        list = "ul";
      }
      out.push(`<li>${escapeHtml(bullet[1])}</li>`);
      continue;
    }

    const numbered = line.match(/^([0-9٠-٩]+)[.)-]\s+(.+)$/);
    if (numbered) {
      if (list !== "ol") {
        closeList();
        out.push("<ol>");
        list = "ol";
      }
      out.push(`<li>${escapeHtml(numbered[2])}</li>`);
      continue;
    }

    closeList();
    out.push(`<p>${escapeHtml(line)}</p>`);
  }

  closeList();
  return out.join("");
}

function cleanStyle(value: string): string {
  return value
    .split(";")
    .map((rule) => {
      const separator = rule.indexOf(":");
      if (separator < 0) return "";
      const property = rule.slice(0, separator).trim().toLowerCase();
      const propertyValue = rule.slice(separator + 1).trim();
      const validator = STYLE_VALIDATORS[property];
      if (!validator || !propertyValue || !validator.test(propertyValue)) return "";
      if (/url\s*\(|expression|javascript:/i.test(propertyValue)) return "";
      return `${property}: ${propertyValue}`;
    })
    .filter(Boolean)
    .join("; ");
}

/** Remove every tag, attribute and style that is not on the allow-list. */
export function sanitizeRichText(value?: string | null): string {
  const html = value || "";
  if (!html) return "";

  const doc = new DOMParser().parseFromString(html, "text/html");
  const root = doc.body;

  root.querySelectorAll(REMOVE_SELECTOR).forEach((node) => node.remove());

  Array.from(root.querySelectorAll("*")).forEach((node) => {
    const element = node as HTMLElement;
    // Already removed with a dangerous ancestor.
    if (!element.parentNode) return;

    const tag = element.tagName.toUpperCase();
    if (!ALLOWED_TAGS.has(tag)) {
      const parent = element.parentNode;
      while (element.firstChild) parent.insertBefore(element.firstChild, element);
      parent.removeChild(element);
      return;
    }

    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();

      if (name === "style") {
        const safeStyle = cleanStyle(attribute.value);
        if (safeStyle) element.setAttribute("style", safeStyle);
        else element.removeAttribute("style");
        return;
      }

      if (tag === "A" && name === "href") {
        if (!/^(https?:\/\/|mailto:|\/)/i.test(attribute.value.trim())) {
          element.removeAttribute(name);
        }
        return;
      }

      if (tag === "A" && (name === "title" || name === "target" || name === "rel")) return;

      element.removeAttribute(attribute.name);
    });

    if (tag === "A") {
      element.setAttribute("target", "_blank");
      element.setAttribute("rel", "noopener noreferrer");
    }
  });

  return root.innerHTML;
}

/** Normalise any stored description (HTML or legacy plain text) for rendering. */
export function normalizeRichText(value?: string | null): string {
  if (!value) return "";
  return sanitizeRichText(isRichTextHtml(value) ? value : plainTextToHtml(value));
}

/** Plain text for cards, search, meta tags and OG payloads. */
export function htmlToPlainText(value?: string | null): string {
  const text = value || "";
  if (!text) return "";
  if (!isRichTextHtml(text)) {
    return text.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }

  const doc = new DOMParser().parseFromString(text, "text/html");
  doc.body.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
  doc.body.querySelectorAll("li").forEach((li) => {
    li.insertBefore(doc.createTextNode("• "), li.firstChild);
  });
  doc.body
    .querySelectorAll("p,div,h1,h2,h3,h4,h5,h6,blockquote,li")
    .forEach((element) => element.append(" "));

  return (doc.body.textContent || "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
