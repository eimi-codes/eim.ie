import { spawnSync } from "node:child_process";

// Keep the header stable on rebuilds of the same revision. A source archive
// without Git history can supply SOURCE_DATE_EPOCH for reproducible output.
export function siteDate(root, epoch = process.env.SOURCE_DATE_EPOCH) {
  if (!epoch) {
    const git = spawnSync("git", ["log", "-1", "--format=%ct", "--",
      "src", "public/style.css", "public/site-settings.js", "tools/build.mjs"],
    { cwd: root, encoding: "utf8" });
    if (git.status === 0) epoch = git.stdout.trim();
  }
  const date = epoch ? new Date(Number(epoch) * 1000) : new Date();
  const options = { timeZone: "Europe/Dublin", year: "numeric", month: "long", day: "numeric" };
  return {
    updatedGa: date.toLocaleDateString("ga-IE", options),
    updatedEn: date.toLocaleDateString("en-GB", options),
    year: date.toLocaleDateString("en-GB", { year: "numeric", timeZone: options.timeZone }),
  };
}
