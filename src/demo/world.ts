import { wetBoat } from "./boat-water";
import { refreshAllPages } from "../engine/scenes/map-runtime";
import { ctx } from "../engine/state/engine-context";
import { G } from "../engine/state/game-state";
import { Plugins } from "../engine/plugin-runtime";
import { art, sound, muteAudio } from "./scene";
import { paintDeck } from "./voyage";
export function attachNeva() {
  let beat = 0;
  const audio = document.querySelector<HTMLButtonElement>("#audio")!;
  let enabled = true;
  audio.onclick = () => {
    enabled = !enabled;
    muteAudio(!enabled);
    audio.textContent = enabled ? "Звук включён" : "Звук выключен";
  };
  Plugins.hooks.update.push(() => {
    if (ctx.blockingRun || ctx.menuOpen) return;
    beat++;
    if (G.quests[1]?.status === "active") {
      G.vars[5] = (G.vars[5] || 0) + 1;
      for (const [id, steps, time] of [
        [1, 3, 300],
        [2, 8, 650],
        [3, 14, 1000],
      ])
        if (!G.switches[id] && (G.steps >= steps || G.vars[5] >= time)) {
          G.switches[id] = true;
          refreshAllPages();
        }
    }
    if (enabled && beat % 240 === 0) {
      sound(beat % 720 === 0 ? "gull" : "splash");
    }
    if (enabled && beat % 50 === 0) {
      const s = (
        window as unknown as {
          Sfx: { tone: (a: number, b: number, c: string, d: number) => void };
        }
      ).Sfx;
      s.tone(
        [262, 330, 392, 440, 392, 330][Math.floor(beat / 50) % 6],
        0.3,
        "sine",
        0.018,
      );
    }
  });
  Plugins.hooks.render.push(
    (
      g: CanvasRenderingContext2D,
      i: { camX: number; camY: number; t: number; cameraZoom: number },
    ) => {
      g.save();
      g.scale(i.cameraZoom, i.cameraZoom);
      g.translate(-i.camX, -i.camY);
      if (ctx.map.id === 1 || ctx.map.id === 2) {
        const texture = art(ctx.map.id === 1 ? "town-map" : "pier-map");
        const bands =
          ctx.map.id === 1
            ? [
                [0, 576],
                [768, 576],
                [1536, 192],
              ]
            : [
                [0, 288],
                [480, 288],
              ];
        const start = ctx.map.id === 1 ? 488 : 410;
        const end = ctx.map.id === 1 ? 666 : 576;
        for (let y = start; y < end; y += 3) {
          const shift = Math.round(2 * Math.sin(i.t / 42 + y * 0.07));
          for (const [x, w] of bands) {
            g.drawImage(
              texture,
              Math.max(0, x + shift),
              y,
              w - Math.abs(shift),
              3,
              x,
              y,
              w,
              3,
            );
          }
        }
      }
      if (ctx.map.id === 2) {
        wetBoat(
          g,
          "boat0",
          94,
          390 + Math.sin(i.t / 32) * 2,
          230,
          115,
          i.t / 60,
          0,
        );
        wetBoat(
          g,
          "boat1",
          458,
          374 + Math.sin(i.t / 30) * 2,
          230,
          115,
          i.t / 60,
          0,
        );
      }
      if (ctx.map.id === 3) {
        paintDeck(g, i.t / 60);
      }
      for (let n = 0; n < 4; n++) {
        const x = (i.t * 0.7 + n * 189) % (ctx.map.width * 48),
          y = ctx.map.id === 1 ? 490 + n * 14 : 60 + n * 17;
        g.strokeStyle = "#fff7d9";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x - 6, y);
        g.lineTo(x, y + 3 + Math.sin(i.t / 10));
        g.lineTo(x + 6, y);
        g.stroke();
      }
      g.restore();
      const chart = document.querySelector<HTMLCanvasElement>("#chart")!,
        c = chart.getContext("2d")!,
        m = ctx.map;
      c.fillStyle = "#345568";
      c.fillRect(0, 0, 216, 108);
      for (let y = 0; y < m.height; y++)
        for (let x = 0; x < m.width; x++)
          if (m.passOv[y * m.width + x] === 1) {
            c.fillStyle = "#d8c6a4";
            c.fillRect(
              (x * 216) / m.width,
              (y * 108) / m.height,
              216 / m.width + 1,
              108 / m.height + 1,
            );
          }
      c.fillStyle = "#db563e";
      const q = ctx.proj.quests.find(
          (q: { id: number }) => G.quests[q.id]?.status === "active",
        ),
        o = (
          window as unknown as {
            NevaObjectives: { id: number; mapId: number; eventId: number }[];
          }
        ).NevaObjectives?.find((o) => o.id === q?.id),
        e = m.events.find(
          (e: { id: number }) => o?.mapId === m.id && e.id === o?.eventId,
        );
      if (e)
        c.fillRect((e.x * 216) / m.width - 3, (e.y * 108) / m.height - 3, 6, 6);
      c.fillStyle = "#1b9b76";
      c.beginPath();
      c.arc(
        (G.player.rx * 216) / m.width,
        (G.player.ry * 108) / m.height,
        3,
        0,
        7,
      );
      c.fill();
      document
        .querySelectorAll("#pins .pin")
        .forEach((el, k) => el.classList.toggle("earned", !!G.inv.item[k + 1]));
    },
  );
  const pins = document.querySelector("#pins")!;
  for (const item of ctx.proj.items) {
    const el = document.createElement("span");
    el.className = "pin";
    el.title = item.name;
    el.textContent = "⚓";
    pins.append(el);
  }
}
