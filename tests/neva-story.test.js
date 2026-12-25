/* Neva campaign. Exercise the engine, interpreter and authored data without a browser.
   Feed keyboard and pointer events to real scenes and tick the real world.
   Rasterization, media playback, DOM layout and storage are test doubles. */
"use strict";

const assert = require("node:assert/strict");
const { getEventListeners, setMaxListeners } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { buildSync } = require("esbuild");
const capture = process.env.NEVA_CAPTURE ? require("./neva-canvas-recorder.cjs") : null;
const project = require("../demo/project.json");
const assets = require("../demo/assets.json");
const objectives = require("../demo/objectives.json");
const ambient = require("../demo/ambient.json");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file));
const engine = buildSync({
  stdin: {
    resolveDir: root,
    loader: "ts",
    contents: `
      export { validateProject } from "./src/shared/schema";
      export { ctx } from "./src/engine/state/engine-context";
      export { initQuestRuntime, G, Quests, evaluateQuestFailures } from "./src/engine/state/game-state";
      export { initInterpServices } from "./src/engine/interpreter/interp";
      export { registerBuiltinCommands } from "./src/engine/interpreter/commands";
      export { scriptApi } from "./src/engine/script-api";
      export { soloHost } from "./src/engine/net/solo-session";
      export { initUiStack, UIStack } from "./src/engine/ui-stack";
      export { slotInfo, autosaveNow, saveLoadMenu } from "./src/engine/state/save";
      export { newGame } from "./src/engine/scenes/title";
      export { update, transferPlayer, handleMapTap, runEventBlocking } from "./src/engine/scenes/map";
      export { refreshAllPages, tilePassable, playerStepPassable } from "./src/engine/scenes/map-runtime";
      export * as story from "./src/demo/story";
      export * as voyage from "./src/demo/voyage";
      export * as arcade from "./src/demo/arcade";
      export { crests } from "./src/demo/arcade-model";
      export { badge, loadArt } from "./src/demo/scene";
      export { attachQuestGuide } from "./src/engine/quest-guide";
      export { Plugins } from "./src/engine/plugin-runtime";
      export { attachNeva } from "./src/demo/world";
      export { attachDeck } from "./src/demo/deck";
      export { attachAmbientWorld } from "./src/demo/ambient-world";
    `,
  },
  bundle: true,
  format: "cjs",
  write: false,
  platform: "node",
}).outputFiles[0].text;

class Png {
  set src(file) {
    this.captureFile = file;
    const bytes = read(file.split("?")[0]);
    assert.equal(bytes.toString("ascii", 1, 4), "PNG", file);
    this.width = bytes.readUInt32BE(16);
    this.height = bytes.readUInt32BE(20);
    this.onload?.();
  }
  async decode() {}
  get naturalWidth() {
    return this.width;
  }
  get naturalHeight() {
    return this.height;
  }
}

class SceneAbort extends AbortController {
  constructor() {
    super();
    setMaxListeners(80, this.signal);
  }
}

function element() {
  const parts = new Map();
  const context = capture?.recorder() || {
    drawImage(image) {
      assert.ok(image, "scene requested an unloaded image");
    },
  };
  for (const key of "fillRect strokeRect clearRect beginPath moveTo lineTo bezierCurveTo stroke ellipse arc save restore rotate scale translate fill fillText rect clip closePath".split(
    " ",
  )) {
    if (!capture) context[key] = () => {};
  }
  return Object.assign(new EventTarget(), {
    dataset: {},
    hasAttribute() { return false; },
    style: { setProperty() {} },
    classList: {
      toggle() {},
      add() {},
      remove() {},
      contains() {
        return false;
      },
    },
    setAttribute() {},
    appendChild() {},
    append() {},
    remove() {},
    before() {},
    replaceChildren() {},
    setPointerCapture() {},
    hasPointerCapture() {
      return true;
    },
    querySelector(selector) {
      if (!parts.has(selector)) parts.set(selector, element());
      return parts.get(selector);
    },
    querySelectorAll: () => [],
    getContext: () => context,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 720, height: 360 }),
  });
}
async function setup(gpsChoices = ["Digit3"]) {
  const events = [],
    messages = [],
    storage = new Map();
  const keyboard = new EventTarget();
  const frames = [];
  let scene = null,
    marker;
  const module = { exports: {} };
  const realm = vm.createContext({
    module,
    exports: module.exports,
    require,
    structuredClone,
    URLSearchParams,
    location: { search: "" },
    Image: Png,
    document: Object.assign(element(), { createElement: element, documentElement: element() }),
    Event,
    AbortController: SceneAbort,
    addEventListener: keyboard.addEventListener.bind(keyboard),
    removeEventListener: keyboard.removeEventListener.bind(keyboard),
    dispatchEvent: keyboard.dispatchEvent.bind(keyboard),
    requestAnimationFrame: (fn) => frames.push(fn),
    NevaObjectives: objectives,
    localStorage: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
    console: { ...console, error: assert.fail, warn: assert.fail },
    setTimeout: (callback) => queueMicrotask(callback),
    RPGATLAS_ASSETS: assets,
    RPGATLAS_GAME_ID: "neva-grisha-masha-v1",
  });
  realm.window = realm;
  for (const file of [
    "js/assets.js",
    "js/plugins.js",
    "js/data.js",
    "js/quests.js",
  ]) {
    vm.runInContext(read(file).toString(), realm, { filename: file });
  }
  const { RA, Assets } = realm;
  realm.Sfx = { play() {}, noise() {}, tone() {} };
  realm.RPGAtlasDeps = { RA, Assets, Sfx: realm.Sfx, Music: { play() {} } };
  vm.runInContext("(() => {\n" + engine + "\n})()", realm);
  const api = module.exports;
  const { ctx, G } = api;
  Object.assign(ctx, {
    proj: api.validateProject(RA.migrateProject(RA.clone(project)), "load"),
    stage: element(),
    fader: element(),
    uiLayer: element(),
    showMessage: (_, text) => messages.push(text),
    SCREEN_W: project.system.screenWidth,
    SCREEN_H: project.system.screenHeight,
    Input: {
      pressed: () => false,
      poll() {},
      consume: () => false,
      setTouchAction() {},
      dir: () => -1,
    },
  });
  ctx.stage.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width: ctx.SCREEN_W,
  });
  ctx.stage.append = (el) => {
    if (el.className === "world-marker") marker = el;
    if (el.dataset.scene) {
      assert.equal(scene, null, "scenes must not overlap");
      events.push(el.dataset.scene);
      scene = el;
      el.remove = () => {
        scene = null;
      };
    }
  };
  api.initQuestRuntime();
  api.initUiStack(() => ctx.uiLayer);
  api.initInterpServices({
    ...api,
    getProj: () => ctx.proj,
    presentation: { message: (_, data) => messages.push(data.text) },
  });
  api.registerBuiltinCommands();
  api.soloHost.setTickFn(api.update);
  await Assets.loadExternalAssets(ctx.proj);

  await api.loadArt();
  capture?.freeze();
  api.attachQuestGuide(objectives, 1);
  api.attachAmbientWorld(ambient);
  api.attachNeva();
  api.attachDeck();
  realm.Neva = {
    ...api.story,
    ...api.voyage,
    ...api.arcade,
    save: api.autosaveNow,
    badge: api.badge,
  };

  const inputs = [keyboard, realm.document].flatMap((target) =>
    ["keydown", "keyup", "visibilitychange", "blur"].map((key) => ({
      target,
      key,
      initial: getEventListeners(target, key).length,
    })),
  );
  let now = 0,
    run = 0;
  let previousScene = null, sceneFrame = 0;
  const captured = new Set();
  function playFrame() {
    const id = scene?.dataset.scene;
    sceneFrame = id === previousScene ? sceneFrame + 1 : 0;
    previousScene = id;
    const at = { gps: 0, fleet: 400, board: 110, cruise: 135, waves: 120, stop: 85, weeds: 20, resume: 70 };
    capture?.reset(sceneFrame === at[id] && !captured.has(id));
    const code =
      id === "gps" && gpsChoices.length ? gpsChoices.shift() : "Enter";
    if (id) keyboard.dispatchEvent(Object.assign(new Event("keydown"), { code }));
    // For the first attempt, steer away from the next crest. The replay
    // deliberately stays put to verify the two distinct wave badges.
    if (id === "waves" && !G.inv.item[6]) {
      const next = api.crests.find((c) => c.crossing > run);
      scene.querySelector("canvas").dispatchEvent(
        Object.assign(new Event("pointerdown"), {
          pointerId: 1,
          clientX: next?.x > 350 ? 175 : 535,
          clientY: 270,
        }),
      );
      run += 0.04;
    }
    now += 40;
    for (const frame of frames.splice(0)) frame(now);
    if (capture && id && scene && sceneFrame === at[id] && !captured.has(id)) {
      captured.add(id);
      fs.writeFileSync(`/tmp/neva-${id}-canvas.json`, JSON.stringify(capture.serialize(scene.querySelector("canvas"))));
    }
  }
  await api.newGame();
  function checkIdle(id) {
    playFrame();
    assert.equal(scene, null, "no lingering modal");
    assert.ok(!ctx.modalWorldPaused);
    assert.equal(
      frames.length,
      1,
      "only the map guide should continue scheduling frames",
    );
    assert.equal(
      marker.hidden,
      objectives.find((q) => q.id === id).eventId === null,
    );
    const objective =
      realm.document.querySelector("#guide-objective").textContent;
    assert.equal(objective, project.quests.find((q) => q.id === id).shortDesc);
    for (const { target, key, initial } of inputs) {
      assert.equal(
        getEventListeners(target, key).length,
        initial,
        "orphaned " + key + " listener",
      );
    }
    const canvas = element();
    canvas.width = 768;
    canvas.height = 576;
    capture?.reset(true);
    api.Plugins.fireRender(canvas.getContext(), {
      camX: 0,
      camY: 0,
      cameraZoom: 1,
      t: ctx.globalT,
      w: ctx.SCREEN_W,
      h: ctx.SCREEN_H,
    });
    if (capture && G.mapId === 3)
      fs.writeFileSync("/tmp/neva-deck-canvas.json", JSON.stringify(capture.serialize(canvas)));
  }
  async function settle() {
    for (let i = 0; i < 3000; i++) {
      if (ctx.blockingRun) {
        await new Promise(setImmediate);
        playFrame();
      }
      if (!ctx.blockingRun && !G.player.moving && !G.player.route) return;
      api.soloHost.tick();
    }
    assert.fail(`world did not return control: ${JSON.stringify({map:G.mapId, scene:scene?.dataset.scene, blocking:ctx.blockingRun, moving:G.player.moving, route:G.player.route,events})}`);
  }
  return { ...api, storage, messages, events, Assets, settle, checkIdle };
}
test("Neva · the project loads, all tiles and event references resolve", async () => {
  const { ctx, G, Assets } = await setup();
  assert.equal(G.mapId, project.system.startMapId);
  assert.equal(G.followers.length, 1);
  assert.equal(ctx.proj.maps.length, 3);
  assert.equal(Assets.TILE, 48);
  const keys = new Set(assets.map((a) => "asset:" + a.type + "/" + a.name));
  assert.equal(keys.size, assets.length);
  for (const key of JSON.stringify(project).match(/asset:[\w.-]+\/[\w.-]+/g))
    assert.ok(keys.has(key), key);
  for (const m of project.maps) {
    const cells = m.width * m.height;
    assert.equal(m.passOv.length, cells);
    assert.equal(new Set(m.events.map((e) => e.id)).size, m.events.length);
    for (const layer of Object.values(m.layers))
      assert.equal(layer.length, cells);
    m.layers.ground.forEach((id, index) => {
      const tile = Assets.tiles[id];
      assert.ok(tile?.external, "tile " + id);
      assert.equal(tile.pass, m.passOv[index] === 1);
    });
  }
  for (const target of [...objectives, ...ambient]) {
    const m = project.maps.find((m) => m.id === target.mapId);
    assert.ok(m);
    if (target.eventId === null) continue;
    const event = m.events.find((e) => e.id === target.eventId);
    assert.ok(event);
    assert.equal(m.passOv[event.y * m.width + event.x], 1);
    for (const [x, y] of target.waypoints || [])
      assert.equal(m.passOv[y * m.width + x], 1);
  }
  assert.deepEqual(
    objectives.map((q) => q.id),
    project.quests.map((q) => q.id),
  );
});
test("Neva · walk, sail, reload autosaves, finish chapter five and replay the arcade", async () => {
  const {
    ctx,
    G,
    events,
    messages,
    soloHost,
    slotInfo,
    UIStack,
    saveLoadMenu,
    newGame,
    settle,
    checkIdle,
    handleMapTap,
    playerStepPassable,
    runEventBlocking,
    tilePassable,
    storage,
  } = await setup();

  async function tap(x, y) {
    const sx =
      x + 0.5 - Math.max(0, Math.min(ctx.map.width - 16, G.player.rx - 7.5));
    const sy =
      y + 0.5 - Math.max(0, Math.min(ctx.map.height - 12, G.player.ry - 5.5));
    assert.ok(
      sx > 0 && sx < 16 && sy > 0 && sy < 12,
      `Offscreen tap (${x},${y})`,
    );
    handleMapTap(sx * 48, sy * 48);
    await settle();
  }
  const interact = async (id) => {
    const rt = ctx.evRTs.find((e) => e.ev.id === id);
    assert.equal(rt.page?.trigger, "action");
    if (G.mapId === 3) {
      // The demo conversation adapter invokes this same event entry point.
      // Cinematic seats do not depend on pathfinding or player proximity.
      const position = [G.player.x, G.player.y];
      const run = runEventBlocking(rt);
      await settle();
      await run;
      assert.deepEqual([G.player.x, G.player.y], position);
      assert.equal(ctx.Input.dir(), -1, "aboard has no walking input");
      return;
    }
    assert.equal(
      playerStepPassable(rt.x, rt.y),
      false,
      "click-to-move needs an adjacent stop",
    );
    await tap(rt.x, rt.y);
  };
  function checkpoint(id, mapId) {
    checkIdle(id);
    assert.equal(G.mapId, mapId);
    assert.ok(playerStepPassable(G.player.x, G.player.y), "valid landing");
    const save = slotInfo(0).data;
    assert.equal(save.mapId, mapId);
    for (const q of objectives) {
      const expected =
        q.id < id ? "completed" : q.id === id ? "active" : undefined;
      assert.equal(
        G.quests[q.id]?.status,
        expected,
        `quest ${q.id} while playing ${id}`,
      );
      assert.equal(
        save.quests[q.id]?.status,
        expected,
        `autosave for ${q.id} while playing ${id}`,
      );
    }
  }
  async function reload(slot = 0) {
    const previous = slotInfo(slot).data;
    const eventCount = events.length;
    await newGame();
    const load = saveLoadMenu("load");
    if (slot === 1) UIStack.at(-1).onKey("down");
    UIStack.at(-1).onKey("ok");
    assert.ok(await load);
    assert.equal(G.mapId, previous.mapId);
    assert.deepEqual(G.quests, previous.quests);
    assert.deepEqual(G.vars, previous.vars);
    assert.deepEqual(G.inv, previous.inv);
    assert.deepEqual(
      [G.player.x, G.player.y],
      [previous.player.x, previous.player.y],
    );
    soloHost.tick();
    await settle();
    assert.equal(events.length, eventCount, "no cutscene repeats on Continue");
  }
  soloHost.tick();
  await settle();
  checkpoint(1, 1);
  assert.deepEqual(events, ["phone"]);
  assert.equal(tilePassable(11, 10), false, "water");
  assert.equal(tilePassable(12, 10), true, "bridge");
  for (const [x, y] of [
    [10, 8],
    [13, 10],
    [16, 14],
  ]) {
    await tap(x, y);
    assert.deepEqual([G.player.x, G.player.y], [x, y]);
    soloHost.tick();
    await settle();
  }
  assert.ok(G.steps >= 14);
  assert.deepEqual(events, ["phone", "gps"]);
  checkpoint(2, 1);
  await reload();
  await tap(16, 14);
  await interact(5); // guide at the meeting point
  checkpoint(3, 1);
  await interact(6); // stairs
  checkpoint(4, 2);
  assert.equal(tilePassable(1, 8), false, "river");
  await reload();
  await interact(2); // up to town and back, without a second arrival
  checkpoint(4, 1);
  await interact(6);
  checkpoint(4, 2);
  await interact(1); // boarding
  checkpoint(5, 3);
  assert.equal(tilePassable(7, 7), false, "outside the deck");
  await reload();
  await interact(1); // father
  checkpoint(6, 3);
  assert.equal(G.vars[3], 0);
  assert.equal(G.vars[4], 25);
  await reload();
  await interact(2); // mother
  checkpoint(7, 3);
  await reload();
  assert.deepEqual(events, [
    "phone",
    "gps",
    "fleet",
    "board",
    "cruise",
    "waves",
    "stop",
    "weeds",
    "resume",
  ]);
  assert.equal(G.vars[1], 10);
  assert.ok(messages.some((text) => text.includes("первого раза")));
  await interact(1); // optional replay
  assert.equal(events.at(-1), "waves");
  assert.equal(G.vars[1], 11);
  assert.ok(G.vars[3] > 0);
  assert.equal(G.vars[3] + G.vars[4], 25);
  await reload();
  assert.equal(G.vars[1], 11);
  checkpoint(7, 3);
  const write = saveLoadMenu("save");
  UIStack.at(-1).onKey("ok");
  await write;
  await reload(1);
  checkpoint(7, 3);
  assert.deepEqual(
    [...storage.keys()],
    [
      "rpgatlas_neva-grisha-masha-v1_save_0",
      "rpgatlas_neva-grisha-masha-v1_save_1",
    ],
  );
});

test("Neva · a stationary player gets the call and can keep retrying GPS", async () => {
  const { G, soloHost, settle, checkIdle, events } = await setup([
    "Digit1",
    "Digit2",
    "Digit4",
    "Digit1",
    "Digit3",
  ]);
  for (let i = 0; i < 1800 && !G.quests[2]; i++) {
    soloHost.tick();
    await settle();
  }
  assert.equal(G.steps, 0);
  assert.deepEqual(events, ["phone", "gps"]);
  assert.equal(G.vars[2], 5);
  assert.equal(G.inv.item[1], 1);
  assert.equal(G.inv.item[2], undefined);
  checkIdle(2);
});
