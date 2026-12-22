import { escapeXml } from "./sitemap.mjs";

const site = "https://eim.ie";
const author = "Éimí Mhic an Ridire";
const title = author + " — Postanna | Posts";

function entry({ head, file, feedMonth, feedUpdated }) {
  // Use the same plain Unicode text as the article's structured data.
  const block = head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const data = block && JSON.parse(block[1]);
  const post = (data?.["@graph"] ?? [data]).find(node => node?.["@type"] === "BlogPosting");
  const url = new URL("/" + file, site).href;
  if (!post?.headline || !post.description || post.url !== url) {
    throw new Error(`${file}: expected BlogPosting with headline, description and canonical URL`);
  }
  // An archive entry with month-only provenance has no invented publication day.
  const published = post.datePublished;
  const updated = post.dateModified || feedUpdated || published;
  if (!(published || feedMonth) || !updated || !Number.isFinite(Date.parse(updated))) {
    throw new Error(`${file}: missing feed dates`);
  }
  return {
    id: escapeXml(url), title: escapeXml(post.headline), summary: escapeXml(post.description),
    order: published || feedMonth, published: published && new Date(published),
    updated: new Date(updated).toISOString(),
  };
}

export function createFeeds(pages, urls) {
  const posts = pages
    .filter(p => p.file.startsWith("posts/") && urls.has(new URL("/" + p.file, site).href))
    .map(entry)
    .sort((a, b) => b.order.localeCompare(a.order) || a.id.localeCompare(b.id));
  if (!posts.length) throw new Error("No published posts for feeds");
  const latest = posts.map(p => p.updated).sort().at(-1);
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${title}</title>
    <link>${site}/posts.htm</link>
    <description>Gaeilge, inrochtaineacht agus ríomhairí Mac | Irish, accessibility and classic Macs</description>
    <atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml"/>
    <lastBuildDate>${new Date(latest).toUTCString()}</lastBuildDate>
${posts.map(p => `    <item>
      <title>${p.title}</title>
      <link>${p.id}</link>
      <guid isPermaLink="true">${p.id}</guid>
      <description>${p.summary}</description>${p.published ? `
      <pubDate>${p.published.toUTCString()}</pubDate>` : ""}
    </item>`).join("\n")}
  </channel>
</rss>
`;
  const atom = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${title}</title>
  <id>${site}/atom.xml</id>
  <link href="${site}/atom.xml" rel="self" type="application/atom+xml"/>
  <link href="${site}/posts.htm" rel="alternate"/>
  <author><name>${author}</name></author>
  <updated>${latest}</updated>
${posts.map(p => `  <entry>
    <title>${p.title}</title>
    <id>${p.id}</id>
    <link href="${p.id}"/>
    <updated>${p.updated}</updated>${p.published ? `
    <published>${p.published.toISOString()}</published>` : ""}
    <summary>${p.summary}</summary>
  </entry>`).join("\n")}
</feed>
`;
  return { rss, atom };
}
