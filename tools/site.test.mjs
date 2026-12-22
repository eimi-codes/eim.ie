import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { siteDate } from "./site-date.mjs";
import { changedPages, notify, published } from "./indexnow.mjs";
import { createFeeds } from "./feeds.mjs";

const read = file => readFile("public/" + file, "utf8");
const root = "https://eim.ie/";
const article = root + "posts/2026/bainis-eim1.htm";
const sitemap = new Set(Array.from((await read("sitemap.xml")).matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]));

test("Dublin dates follow the source timestamp even near midnight in summer", () => {
  const date = siteDate(".", Date.parse("2026-07-01T23:30:00Z") / 1000);
  assert.equal(date.updatedGa, "2 Iúil 2026");
  assert.equal(date.updatedEn, "2 July 2026");
});

test("pages have one primary heading, feed links and usable related posts", async () => {
  assert.ok(sitemap.has(root + "now.htm"));
  for (const url of sitemap) {
    const file = decodeURIComponent(new URL(url).pathname.slice(1)) || "index.htm";
    const text = await read(file);
    assert.equal(text.match(/<h1\b/g)?.length, 1, file);
    assert.match(text, /role="main" tabindex="-1">[\s\S]*?<h1\b/);
    for (const feed of ["rss", "atom"]) assert.ok(text.includes(`href="/${feed}.xml"`));
    if (file.startsWith("posts/")) {
      const section = text.match(/<div class="related">([\s\S]*?)<\/div>/)?.[1];
      assert.ok(section, file);
      const links = Array.from(section.matchAll(/href="([^"]+)"/g), m => new URL(m[1], url).href);
      assert.ok(links.length >= 2 && links.every(link => link !== url && sitemap.has(link)), file);
    }
  }
});

test("the nested error page works with root-relative links and stays out of search", async () => {
  const page = await read("404.html");
  assert.match(page, /noindex/);
  assert.doesNotMatch(page, /href="(?!\/|https:|#)/);
  assert.ok(![...sitemap].some(link => link.includes("/404")));
});

test("feeds cover only canonical posts and keep stable IDs and accurate dates", async () => {
  const rss = await read("rss.xml");
  const atom = await read("atom.xml");
  const posts = [...sitemap].filter(url => url.includes("/posts/")).sort();
  assert.deepEqual(Array.from(rss.matchAll(/<guid[^>]*>(.*?)<\/guid>/g), m => m[1]).sort(), posts);
  assert.deepEqual(Array.from(atom.matchAll(/<entry>\s*<title>.*?<\/title>\s*<id>(.*?)<\/id>/g), m => m[1]).sort(), posts);
  const old = atom.split("<entry>").find(item => item.includes("passbolt-to-vaultwarden.htm"));
  assert.doesNotMatch(old, /<published>/);
  assert.match(atom, /Éimí Mhic an Ridire agus bainis EIM1/);
  const data = { "@type": "BlogPosting", url: article, headline: "É & Í", description: "<test>", datePublished: "2026-12-21" };
  const page = { file: "posts/2026/bainis-eim1.htm", head: `<script type="application/ld+json">${JSON.stringify(data)}</script>` };
  const feeds = createFeeds([page, { file: "posts/hidden.htm" }], new Set([article]));
  assert.match(feeds.rss, /É &amp; Í/);
  assert.match(feeds.atom, /&lt;test&gt;/);
});

test("IndexNow selects changed canonical pages and checks the live response before submission", async () => {
  const files = changedPages(["src/pages/index.htm", "src/pages/404.htm", "src/pages/hidden.htm",
    "src/pages/posts/2026/bainis-eim1.htm", "public/index.htm"], sitemap);
  assert.deepEqual([...files.keys()], [root, article]);
  const expected = new Map([[article, "live"]]);
  for (const response of [new Response("old"), new Response("live", {status: 301}),
    new Response("live", {headers: {"X-Robots-Tag":"noindex"}})]) {
    assert.equal(await published(expected, async () => response), false);
  }
  assert.equal(await published(expected, async () => new Response("live")), true);
  await notify("a".repeat(32), [article], async (endpoint, options) => {
    assert.equal(endpoint, "https://api.indexnow.org/indexnow");
    assert.deepEqual(JSON.parse(options.body).urlList, [article]);
    return new Response(null, {status: 202});
  });
  await assert.rejects(notify("a".repeat(32), ["https://example.org/"]), /Invalid/);
});
