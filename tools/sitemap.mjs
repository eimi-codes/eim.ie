const origin = "https://eim.ie";

// Read the site's static head tags only. Ignore examples in comments and scripts.
function metadata(head) {
  const html = head.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  const tags = /<(meta|link)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  const attribute = /\s+([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  const canonicals = [];
  let noindex = false;
  for (const [, tag, attributes] of html.matchAll(tags)) {
    const attrs = {};
    for (const [, key, quoted, single, bare] of attributes.matchAll(attribute)) {
      attrs[key.toLowerCase()] = (quoted ?? single ?? bare).trim().replace(/&amp;/gi, "&");
    }
    const rel = attrs.rel?.toLowerCase().split(/\s+/);
    if (tag.toLowerCase() === "link" && rel?.includes("canonical")) {
      canonicals.push(attrs.href);
    }
    if (
      tag.toLowerCase() === "meta" &&
      /^(robots|googlebot|bingbot)$/i.test(attrs.name) &&
      /(?:^|[,\s])(noindex|none)(?:$|[,\s])/i.test(attrs.content)
    ) {
      noindex = true;
    }
  }
  return { canonicals, noindex };
}

function redirectSources(rules) {
  const sources = new Set();
  for (const line of rules.split(/\r?\n/)) {
    const [from, , status = "302"] = line.trim().split(/\s+/);
    if (!from || from.startsWith("#") || status === "200") continue;
    // _redirects currently uses literal paths. Don't silently miss a new pattern.
    if (!from.startsWith("/") || /[*:]/.test(from)) {
      throw new Error(`Unsupported sitemap redirect pattern: ${from}`);
    }
    sources.add(new URL(from, origin).pathname);
  }
  return sources;
}

export function escapeXml(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

export function canonicalUrls(pages, rules) {
  const redirects = redirectSources(rules);
  const urls = new Set();
  for (const { file, head } of pages) {
    // The homepage is served by the / -> /index.htm 200 rewrite.
    const expected = new URL(origin);
    expected.pathname = file === "index.htm" ? "/" : "/" + file;
    if (redirects.has(expected.pathname)) continue;

    const { canonicals, noindex } = metadata(head);
    if (noindex) continue;
    if (canonicals.length !== 1 || !canonicals[0]) {
      throw new Error(`${file}: expected one canonical link`);
    }
    const [href] = canonicals;
    if (!href.startsWith(origin + "/") || new URL(href).href !== expected.href) {
      throw new Error(`${file}: expected canonical ${expected.href}, got ${href}`);
    }
    urls.add(expected.href);
  }

  if (!urls.size) throw new Error("No indexable pages for the sitemap");
  return urls;
}

export function createSitemap(pages, rules) {
  return renderSitemap(canonicalUrls(pages, rules));
}

export function renderSitemap(urls) {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...[...urls].sort().map(url => `  <url><loc>${escapeXml(url)}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");
}
