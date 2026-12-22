import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { createSitemap } from "./sitemap.mjs";

const home = { file: "index.htm", head: '<link rel="canonical" href="https://eim.ie/">' };
const rules = "/ /index.htm 200\n/index.htm / 301\n/old.htm / 301";

test("keeps the root rewrite and excludes aliases and noindex pages", () => {
  const xml = createSitemap([
    home,
    { file: "old.htm", head: '<link rel="canonical" href="https://eim.ie/old.htm">' },
    { file: "draft.htm", head: "<meta content='follow, NOINDEX' name='robots'>" },
    { file: "private.htm", head: '<meta name="robots" content="none">' },
  ], rules);
  assert.deepEqual(xml.match(/<loc>.*?<\/loc>/g), ["<loc>https://eim.ie/</loc>"]);
});

test("escapes URLs, ignores examples in comments and scripts, and sorts consistently", () => {
  const article = {
    file: "posts/é&í.htm",
    head: `<!-- ${home.head} --><script type="application/ld+json">"${home.head}"</script>
      <LINK href='https://eim.ie/posts/é&amp;í.htm'
            REL='canonical'>`,
  };
  const xml = createSitemap([article, home], rules);
  assert.equal(xml, createSitemap([home, article], rules));
  assert.ok(xml.includes("<loc>https://eim.ie/posts/%C3%A9&amp;%C3%AD.htm</loc>"));
});

test("rejects ambiguous, missing and incorrect canonicals", () => {
  for (const head of ["", home.head + home.head]) {
    assert.throws(() => createSitemap([{ ...home, head }], rules), /index.htm: expected one canonical/);
  }
  for (const href of ["/", "http://eim.ie/", "https://example.org/", "https://eim.ie/index.htm",
    "https://eim.ie/?ref=share", "https://eim.ie/#english"]) {
    const head = home.head.replace("https://eim.ie/", href);
    assert.throws(() => createSitemap([{ ...home, head }], rules), /index.htm: expected canonical/);
  }
});

test("fails visibly on unsupported redirect patterns or an empty sitemap", () => {
  assert.throws(() => createSitemap([home], "/posts/* / 301"), /redirect pattern/);
  assert.throws(() => createSitemap([], rules), /No indexable pages/);
});

test("the actual build tracks new and removed pages, ignoring stale output", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "eim-ie-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const file of ["src", "tools", "public/_redirects", "public/site-settings.js",
    "public/style.css", "public/email-signature.html"]) {
    await cp(file, path.join(dir, file), { recursive: true });
  }
  const build = async () => {
    execFileSync(process.execPath, ["tools/build.mjs"], { cwd: dir });
    return readFile(path.join(dir, "public/sitemap.xml"), "utf8");
  };
  const current = await build();
  assert.equal(current, await readFile("public/sitemap.xml", "utf8"));
  assert.match(current, /<loc>https:\/\/eim\.ie\/posts\/2026\/bainis-eim1\.htm<\/loc>/);
  assert.doesNotMatch(current, /email[-_]signature|\/index\.htm/);
  const post = await readFile("src/pages/posts/2026/bainis-eim1.htm", "utf8");
  const extra = path.join(dir, "src/pages/posts/2026/sitemap-test.htm");
  await writeFile(extra, post.replaceAll("bainis-eim1.htm", "sitemap-test.htm"));
  assert.ok((await build()).includes("<loc>https://eim.ie/posts/2026/sitemap-test.htm</loc>"));
  await rm(extra);
  assert.equal(await build(), current);
});

test("robots.txt points to the production sitemap and permits crawling", async () => {
  const robots = await readFile("public/robots.txt", "utf8");
  assert.match(robots, /^Sitemap: https:\/\/eim\.ie\/sitemap\.xml$/m);
  assert.match(robots, /^User-agent: \*$/m);
  assert.doesNotMatch(robots, /^Disallow:[ \t]*\//im);
});
