import { test, expect } from "@playwright/test";

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

test("Snowy Love unlock, settings and collection", async ({ page }) => {
  test.setTimeout(90000);
  const button = (id) => page.locator(`#snowy [data-id="${id}"]`);
  await page.goto("/demo.html");
  await page.keyboard.type("00000000");
  await expect(page.locator(".digits")).toHaveText("");
  await page.keyboard.type("19");
  await page.keyboard.press("Backspace");
  await expect(page.locator(".digits")).toHaveText("1");
  await page.keyboard.press("Delete");
  for (const digit of "05062026") await button(digit).tap();
  await expect(button("resume")).toBeDisabled();
  await expect(button("secret")).toBeDisabled();
  expect(
    await page
      .locator("#snowy")
      .evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.scrollHeight <= el.clientHeight,
      ),
  ).toBe(true);
  await button("settings").tap();
  await button("motion").tap();
  await page.locator('[data-channel="bgm"]').fill("37");
  await page.reload();
  await page.keyboard.type("05062026");
  await button("settings").tap();
  await expect(page.locator('[data-channel="bgm"]')).toHaveValue("37");
  await expect(button("motion")).toContainText("Выкл");
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    const quests = Object.fromEntries(
      [1, 3, 4, 5].map((id) => [id, { status: "completed" }]),
    );
    localStorage.setItem(
      "rpgatlas_neva-grisha-masha-v1_save_0",
      JSON.stringify({ ts: 1, data: { quests } }),
    );
  });
  await button("stories").tap();
  await expect(page.locator(".stories")).toContainText("80%");
  await expect(page.locator(".empty .crystal")).toHaveCount(2);
  await expect
    .poll(() =>
      page
        .locator(".cover")
        .evaluateAll((imgs) =>
          Math.min(...imgs.map((img) => img.naturalWidth)),
        ),
    )
    .toBeGreaterThan(0);
  await button("home").tap();
  await expect(button("secret")).toBeDisabled();
  await expect(button("secret")).toContainText("0 / 2");
  // Two slots with the same completed story still give one snowflake.
  await page.evaluate(() => {
    const quests = Object.fromEntries(
      [1, 3, 4, 5, 6].map((id) => [id, { status: "completed" }]),
    );
    for (const slot of [0, 1])
      localStorage.setItem(
        "rpgatlas_neva-grisha-masha-v1_save_" + slot,
        JSON.stringify({ ts: slot + 1, data: { quests } }),
      );
  });
  await button("stories").tap();
  await expect(page.locator(".stories")).toContainText("100%");
  await expect(page.locator(".earned .crystal")).toHaveCount(1);
  await button("home").tap();
  await page.reload();
  await page.keyboard.type("05062026");
  await expect(button("secret")).toBeDisabled();
  await expect(button("secret")).toContainText("1 / 2");
  await button("stories").tap();
  await button("play1").tap();
  const act = (id) => page.locator('[data-act="' + id + '"]').tap();
  const point = async (x, y) => {
    const canvas = page.locator(".workshop canvas");
    await canvas.scrollIntoViewIfNeeded();
    const b = await canvas.boundingBox();
    await page.touchscreen.tap(
      b.x + (x * b.width) / 240,
      b.y + (y * b.height) / 160,
    );
  };
  await act("next");
  for (let i = 0; i < 5; i++) await act("add");
  for (let i = 0; i < 6; i++) await act("mix");
  await act("next");
  await act("w2");
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 8; i++)
      await point(64 + (i % 4) * 37, 78 + Math.floor(i / 4) * 42);
    if (j) await act("oven");
    await act("next");
  }
  for (const pos of [
    [104, 101],
    [146, 92],
    [87, 102],
    [157, 103],
    [87, 69],
    [141, 67],
    [104, 117],
    [157, 46],
  ])
    await point(...pos);
  await act("next");
  await act("d2");
  await point(135, 60);
  await page.reload();
  await page.keyboard.type("05062026");
  await button("resume").tap();
  await act("next");
  await act("next");
  await act("break");
  await act("exit");
  await expect(button("secret")).toContainText("2 / 2");
  await button("secret").tap();
  const parcels = page.locator(".giftRoom button.parcel");
  await expect(parcels).toHaveCount(5);
  await expect(page.locator(".hunt output")).toHaveText("0/5");
  const order = [4, 1, 3, 0, 2];
  for (const i of [4, 4, 1, 3, 0, 2]) {
    const gift = parcels.nth(i);
    await expect(gift).toHaveCSS("pointer-events", "auto");
    await expect(gift).toHaveCSS("opacity", "0");
    if (i % 2) await gift.click();
    else await gift.tap();
    await expect(page.locator("dialog img")).toBeVisible();
    await expect(page.locator("dialog h2")).toHaveText("Воспоминание " + (order.indexOf(i) + 1) + " из 5");
    await page.locator("dialog button").tap();
    await expect(page.locator(".hunt output")).toHaveText((order.indexOf(i) + 1) + "/5");
  }
  await expect(page.locator(".wish")).toBeVisible();
  await button("home").tap();
  await button("secret").tap();
  await expect(page.locator(".found")).toHaveCount(5);
  await parcels.nth(4).tap();
  await expect(page.locator("dialog h2")).toHaveText("Воспоминание 1 из 5");
});

test("Desktop assembly, intact ending and repeat reward", async ({ page }) => {
  test.setTimeout(70000);
  await page.setViewportSize({ width: 1366, height: 900 });
  const key = "snowy-love-v1:gingerbread-house-v1";
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/demo.html");
  const resume = async (stage, n) => {
    await page.evaluate(
      ({ key, stage, n }) => {
        localStorage.setItem(
          key + ":run",
          JSON.stringify({ stage, n, marks: [], start: 0, shape: 1 }),
        );
        localStorage.setItem(key + ":time", String(Date.now()));
      },
      { key, stage, n },
    );
    await page.reload();
    await page.keyboard.type("05062026");
    await page.locator('[data-id="resume"]').click();
  };
  await resume(4, 7);
  const canvas = page.locator(".workshop canvas");
  const act = (id) => page.locator('[data-act="' + id + '"]');
  const drag = async (id, x, y) => {
    const b = await canvas.boundingBox();
    await act(id).dragTo(canvas, {
      targetPosition: { x: (x * b.width) / 240, y: (y * b.height) / 160 },
    });
  };
  await drag("part", 157, 46);
  await act("next").click();
  const b = await canvas.boundingBox();
  await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.45);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.36, {
    steps: 10,
  });
  await page.mouse.up();
  const marks = () =>
    page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k + ":run")).marks.length,
      key,
    );
  expect(await marks()).toBeGreaterThan(1);
  await act("undo").click();
  expect(await marks()).toBe(0);
  await drag("d10", 68, 123);
  await act("next").click();
  await act("next").click();
  await act("keep").click();
  await expect(page.locator(".recipe")).toContainText("Снежинка получена", {
    timeout: 9000,
  });
  await act("exit").click();
  await expect(page.locator('[data-id="secret"]')).toBeDisabled();
  await resume(7, 0);
  await act("break").click();
  await expect(page.locator(".recipe")).toContainText("уже в коллекции", {
    timeout: 9000,
  });
  await act("exit").click();
  await expect(page.locator('[data-id="secret"]')).toContainText("1 / 2");
  expect(errors).toEqual([]);
});
