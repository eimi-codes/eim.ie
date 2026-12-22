import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const site = "https://eim.ie";
const keyLocation = site + "/indexnow.txt";

export function changedPages(paths, sitemap) {
  const pages = new Map();
  for (const path of paths) {
    if (!path.startsWith("src/pages/") || !path.endsWith(".htm")) continue;
    const file = path.slice("src/pages/".length);
    const url = new URL(site);
    url.pathname = file === "index.htm" ? "/" : "/" + file;
    if (sitemap.has(url.href)) pages.set(url.href, "public/" + file);
  }
  return pages;
}

// Cloudflare builds separately from GitHub Actions. Never notify for a
// preview, a redirect or an older production copy, even on a failed deploy.
export async function published(files, request = fetch) {
  for (const [url, expected] of files) {
    const response = await request(url, {
      redirect: "manual", signal: AbortSignal.timeout(10000), cache: "no-cache",
    });
    if (response.status !== 200 || /noindex/i.test(response.headers.get("x-robots-tag"))) return false;
    if (await response.text() !== expected) return false;
  }
  return true;
}

export async function notify(key, urls, request = fetch) {
  if (!/^[a-f0-9]{32}$/.test(key) || urls.some(u => new URL(u).origin !== site)) {
    throw new Error("Invalid IndexNow key or URL");
  }
  const response = await request("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: "eim.ie", key, keyLocation, urlList: urls }),
    redirect: "error", signal: AbortSignal.timeout(20000),
  });
  if (![200, 202].includes(response.status)) throw new Error(`IndexNow HTTP ${response.status}`);
  console.log(`IndexNow HTTP ${response.status} for ${urls.length} URL(s)`);
}

async function main() {
  const { BEFORE, GITHUB_SHA, GITHUB_REF, GITHUB_EVENT_NAME, GITHUB_REPOSITORY } = process.env;
  if (GITHUB_REPOSITORY !== "eimi-codes/eim.ie" || GITHUB_REF !== "refs/heads/main" ||
      GITHUB_EVENT_NAME !== "push" || ![BEFORE, GITHUB_SHA].every(s => /^[a-f0-9]{40}$/.test(s))) {
    throw new Error("IndexNow runs only on production pushes");
  }
  const diff = execFileSync("git", ["diff", "--name-only", "-z", "--diff-filter=AMR",
    BEFORE, GITHUB_SHA, "--", "src/pages"], { encoding: "utf8" });
  const sitemap = await readFile("public/sitemap.xml", "utf8");
  const urls = new Set(Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), m =>
    m[1].replaceAll("&apos;", "'").replaceAll("&amp;", "&")));
  const pages = changedPages(diff.split("\0"), urls);
  if (!pages.size) return;
  const keyFile = await readFile("public/indexnow.txt", "utf8");
  const files = new Map([[keyLocation, keyFile], [site + "/sitemap.xml", sitemap]]);
  for (const [url, file] of pages) files.set(url, await readFile(file, "utf8"));

  for (let attempt = 0; attempt < 30; attempt++) {
    const ready = await published(files).catch(error => {
      console.warn(error.message);
      return false;
    });
    if (ready) return notify(keyFile.trim(), [...pages.keys()]);
    await sleep(15000);
  }
  throw new Error("Cloudflare has not served this revision. No URLs submitted.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
