import { readFileSync, lstatSync, readdirSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = dirname(fileURLToPath(import.meta.url));
const base = "/grusha-game/";

// Classic scripts must run before the module and keep their original order.
// Collect only the game's files, never the entire working directory.
function gamePage() {
  return {
    name: "neva-pages",
    apply: "build",
    generateBundle(_, bundle) {
      const entry = Object.values(bundle).find(
        (item) => item.type === "chunk" && item.isEntry && item.name === "game",
      );
      if (!entry) this.error("Missing game entry");
      const source = readFileSync(join(root, "demo.html"), "utf8");
      const tag = 'src="/src/demo/main.ts"';
      if (!source.includes(tag)) this.error("Unexpected demo entry");
      const html = source.replace(tag, `src="${base}${entry.fileName}"`);
      const files = new Set([
        "LICENSE",
        "demo/fonts/OFL.txt",
        "img/system/icon_set.png",
        "demo/project.json",
        "demo/assets.json",
        "demo/ambient.json",
        "demo/objectives.json",
        "demo/art/love.webp",
        "demo/art/secret.webp",
        "demo/art/voyage-empty.png",
        "demo/art/neva-sunset.webp",
        ...Array.from(
          { length: 5 },
          (_, i) => `demo/art/memories/gift${i + 1}.jpg`,
        ),
      ]);
      for (const [, url] of source.matchAll(/(?:src|href)="([^"]+)"/g)) {
        if (url !== "/src/demo/main.ts") files.add(url);
      }
      for (const file of files) {
        if (!file.endsWith(".css")) continue;
        const css = readFileSync(join(root, file), "utf8");
        for (const [, url] of css.matchAll(/url\(\s*["']?([^"')\s]+)/g)) {
          if (!url.startsWith("data:"))
            files.add(posix.join(posix.dirname(file), url));
        }
      }
      const catalog = JSON.parse(
        readFileSync(join(root, "demo/assets.json"), "utf8"),
      );
      for (const { src } of catalog) files.add(src);
      // loadArt also loads individual scene sprites outside the tile catalog.
      for (const name of [
        "boat-top1",
        "boat1",
        "boat3",
        "cabin-map",
        "panorama",
        "pier-map",
        "town-map",
      ]) {
        files.add("demo/art/" + name + ".png");
      }
      for (const fileName of files) {
        if (
          !/^(?:LICENSE|(?:demo|js|css|img)\/[\w./-]+\.(?:png|jpg|webp|svg|ttf|txt|css|js|json|mp3|wav|ogg|mp4|webm))$/.test(
            fileName,
          ) ||
          fileName.includes("..")
        )
          this.error("Unexpected game path: " + fileName);
        let path = root;
        for (const part of fileName.split("/")) {
          if (!readdirSync(path).includes(part))
            this.error("Missing file or wrong case: " + fileName);
          path = join(path, part);
          if (lstatSync(path).isSymbolicLink())
            this.error("Unexpected symlink: " + fileName);
        }
        this.emitFile({ type: "asset", fileName, source: readFileSync(path) });
      }
      this.emitFile({ type: "asset", fileName: "index.html", source: html });
    },
  };
}

export default defineConfig({
  root,
  base,
  publicDir: false,
  appType: "mpa",
  plugins: [gamePage()],
  build: {
    outDir: "dist-pages",
    emptyOutDir: true,
    target: "esnext",
    sourcemap: false,
    rollupOptions: { input: { game: join(root, "src/demo/main.ts") } },
  },
});
