const ALLOWED_TAGS = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li",
  "h2", "h3", "blockquote", "a", "img", "div", "span", "font",
  "table", "tbody", "tr", "td",
]);
const VOID_TAGS = new Set(["br", "img"]);
const DANGEROUS_CONTENT_TAGS =
  /<(script|style|iframe|object|embed|form|svg|math|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const ALLOWED_NAMED_COLORS = new Set([
  "black", "white", "red", "maroon", "orange", "gold", "yellow",
  "green", "lime", "teal", "cyan", "blue", "navy", "purple",
  "fuchsia", "gray", "grey", "silver", "currentcolor",
]);

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getAttribute(attributes: string, name: string): string | null {
  const match = attributes.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "i"));
  return match?.[2] ?? null;
}

function safeImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && !url.username
      && !url.password
      && (url.hostname === "firebasestorage.googleapis.com" || url.hostname === "storage.googleapis.com");
  } catch {
    return false;
  }
}

function safeLinkUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:")
      && !url.username
      && !url.password;
  } catch {
    return false;
  }
}

function safeTextColor(value: string): string | null {
  const color = value.trim().toLowerCase();
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/.test(color)) return color;
  if (ALLOWED_NAMED_COLORS.has(color)) return color;
  const rgb = color.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/);
  if (!rgb) return null;
  const channels = rgb.slice(1, 4).map(Number);
  if (!channels.every((channel) => channel >= 0 && channel <= 255)) return null;
  if (rgb[4] !== undefined && (Number(rgb[4]) < 0 || Number(rgb[4]) > 1)) return null;
  return color;
}

function safeStyle(rawStyle: string | null): string {
  if (!rawStyle) return "";
  for (const declaration of rawStyle.split(";")) {
    const separator = declaration.indexOf(":");
    if (separator < 0) continue;
    const property = declaration.slice(0, separator).trim().toLowerCase();
    const value = declaration.slice(separator + 1).trim();
    if (property !== "color") continue;
    const color = safeTextColor(value);
    if (color) return ` style="color:${escapeHtml(color)}"`;
  }
  return "";
}

/** Same supported rich-content subset as the CMS sanitizer. */
export function sanitizeNewsHtml(input: string): string {
  let html = input.slice(0, 120_000);
  html = html.replace(DANGEROUS_CONTENT_TAGS, "");
  html = html.replace(/<!--[\s\S]*?-->/g, "");

  return html.replace(
    /<\/?([a-z][a-z0-9]*)\b([^>]*)>/gi,
    (match, rawTag: string, rawAttributes: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return "";
      if (match.startsWith("</")) return VOID_TAGS.has(tag) ? "" : `</${tag === "font" ? "span" : tag}>`;
      if (tag === "br") return "<br>";
      if (tag === "img") {
        const src = getAttribute(rawAttributes, "src")?.trim() ?? "";
        const alt = getAttribute(rawAttributes, "alt")?.trim() ?? "";
        if (!safeImageUrl(src)) return "";
        return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy">`;
      }
      if (tag === "a") {
        const href = getAttribute(rawAttributes, "href")?.trim() ?? "";
        if (!safeLinkUrl(href)) return "";
        return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">`;
      }
      if (tag === "table") {
        const className = getAttribute(rawAttributes, "class")?.trim() ?? "";
        return className === "news-content-columns" ? '<table class="news-content-columns">' : "<table>";
      }
      if (tag === "span") return `<span${safeStyle(getAttribute(rawAttributes, "style"))}>`;
      if (tag === "font") {
        const color = safeTextColor(getAttribute(rawAttributes, "color") ?? "");
        return color ? `<span style="color:${escapeHtml(color)}">` : "<span>";
      }
      return `<${tag}>`;
    },
  );
}

/**
 * CMS inserts YouTube as a normal hyperlink so it survives the editor sanitizer.
 * On the public story page, promote only recognized YouTube links to responsive
 * embeds; ordinary links remain normal links.
 */
export function renderableNewsHtml(input: string): string {
  const safe = sanitizeNewsHtml(input);
  return safe.replace(
    /<a href="https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/watch\?v=|youtube\.com\/shorts\/|youtu\.be\/)([a-zA-Z0-9_-]{11})[^"]*"[^>]*>([\s\S]*?)<\/a>/gi,
    (_match, videoId: string) =>
      `<div class="article-video-embed"><iframe src="https://www.youtube-nocookie.com/embed/${videoId}" title="YouTube video" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>`,
  );
}

export function richTextFallback(value: string): string {
  return `<p>${escapeHtml(value).replace(/\r?\n/g, "<br>")}</p>`;
}


/** Sanitized inline-friendly markup for headlines and compact summaries. */
export function richInlineHtml(input: string, fallback: string): string {
  const html = sanitizeNewsHtml(input || richTextFallback(fallback));

  // A title is rendered inside inline phrasing content (usually an <a> inside
  // an <h3>). The CMS editor can save one or several paragraph/block wrappers
  // in titleHtml. Leaving those tags in place makes the browser's HTML parser
  // repair the server markup before React hydrates it, causing a mismatch.
  // Keep safe inline formatting, but flatten every block boundary to a space.
  return html
    .replace(/<\/?(?:p|div|h[1-6]|ul|ol|li|blockquote|table|tbody|tr|td)\b[^>]*>/gi, " ")
    .replace(/<br\s*\/?\s*>/gi, " ")
    // Headlines already sit inside a Next.js Link. Remove nested links and
    // decorative images while keeping their readable text.
    .replace(/<\/?a\b[^>]*>/gi, " ")
    .replace(/<img\b[^>]*>/gi, " ")
    .replace(/<\/?(?:script|style)\b[^>]*>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}
