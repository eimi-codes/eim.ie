// Optional maintainer task. The static build uses the checked-in JPEGs.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { basename, extname } from "node:path";

const out = "public/img/thumbs";
mkdirSync(out, { recursive: true });
for (const name of ["index", "gallery", "projects"]) {
  const page = readFileSync(`src/pages/${name}.htm`, "utf8");
  for (const [, src] of page.matchAll(/<img data-original="(\/img\/[^"]+)"/g)) {
    const stem = basename(src, extname(src));
    const sizes = name === "index" ? [160, 320] : [320, 640];
    for (const size of sizes) {
      execFileSync("magick", ["public" + src, "-auto-orient", "-colorspace", "sRGB",
        "-background", "#142820", "-alpha", "remove", "-resize", String(size),
        "-strip", "-interlace", "none", "-quality", "84", `${out}/${stem}-${size}.jpg`]);
    }
  }
}
