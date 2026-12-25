// Create/update a local, independent checkout. No network operations.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));
const dest = join(root, ".pages-source");
process.chdir(root);
const git = (cwd, ...args) =>
  execFileSync("git", args, { cwd, encoding: "utf8" }).trimEnd();
if (existsSync(dest)) {
  if (
    lstatSync(dest).isSymbolicLink() ||
    !existsSync(join(dest, ".git")) ||
    git(dest, "rev-parse", "--show-toplevel") !== dest ||
    git(dest, "config", "--local", "grusha.export") !== "pages"
  )
    throw Error("Unexpected destination");
  if (git(dest, "status", "--porcelain"))
    throw Error("Uncommitted changes in .pages-source");
}
await build({
  configFile: join(root, "vite.pages.config.mjs"),
  logLevel: "warn",
});
const files = new Set([
  ".gitignore",
  ".gitattributes",
  ".github/workflows/pages.yml",
  "demo.html",
  "vite.pages.config.mjs",
  "tsconfig.json",
  "package-lock.json",
  "js/patch-notes.js",
  "js/editor/project-io.js",
]);
for (const f of git(
  root,
  "ls-files",
  "--cached",
  "--others",
  "--exclude-standard",
  "--",
  "src",
).split("\n")) {
  if (/^src\/(demo|engine|renderer|platform|shared)\/[\w./-]+\.ts$/.test(f))
    files.add(f);
}
// Include the exact runtime resources copied by the build, excluding generated chunks.
function collect(dir) {
  for (const entry of readdirSync(join(root, "dist-pages", dir), {
    withFileTypes: true,
  })) {
    const path = join(dir, entry.name);
    if (path === "assets" || path === "index.html") continue;
    if (entry.isDirectory()) collect(path);
    else files.add(path);
  }
}
collect("");
const contents = new Map();
for (const file of files) {
  if (!lstatSync(file).isFile()) throw Error("Expected source file: " + file);
  contents.set(file, readFileSync(file));
}
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
pkg.description = "Гриша и Маша: приключение на Неве";
const {
  "build:pages": buildPages,
  "preview:pages": previewPages,
  typecheck,
} = pkg.scripts;
pkg.scripts = {
  build: buildPages,
  preview: previewPages,
  "build:pages": buildPages,
  "preview:pages": previewPages,
  typecheck,
};
contents.set("package.json", Buffer.from(JSON.stringify(pkg, null, 2) + "\n"));
contents.set("README.md", readFileSync("docs/PAGES.md"));
for (const [file, data] of contents) {
  if (data.length >= 100 * 1024 ** 2) throw Error("Oversized file: " + file);
  if (
    !/\.(png|webp|ttf|wav|mp4|webm|ogg|mp3)$/.test(file) &&
    /(?:-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|github_pat_[\w]{50,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16}|sk-[\w-]{35,}|_authToken\s*=)/.test(
      data.toString(),
    )
  )
    throw Error("Possible credential: " + file);
}
if (!existsSync(dest)) {
  mkdirSync(dest);
  git(dest, "init", "-b", "main");
  git(dest, "config", "grusha.export", "pages");
  git(
    dest,
    "remote",
    "add",
    "origin",
    "https://github.com/plebeicart/grusha-game.git",
  );
}
for (const [file, data] of contents) {
  const output = join(dest, file);
  let current = dest;
  for (const part of file.split("/")) {
    current = join(current, part);
    if (existsSync(current) && lstatSync(current).isSymbolicLink())
      throw Error("Unexpected symbolic link: " + file);
  }
  mkdirSync(dirname(output), { recursive: true });
  if (file === "package.json" || file === "README.md")
    writeFileSync(output, data);
  else copyFileSync(file, output);
}
const obsolete = git(dest, "ls-files")
  .split("\n")
  .filter((f) => f && !contents.has(f));
if (obsolete.length)
  throw Error("Review obsolete files in the export: " + obsolete.join(", "));
console.log(
  "Prepared " +
    contents.size +
    " files in " +
    dest +
    ". Review and commit locally.",
);
