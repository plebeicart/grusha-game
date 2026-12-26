import { test, expect } from "@playwright/test";

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

test("Snowy Love unlock, settings and collection", async ({ page }) => {
  test.setTimeout(120000);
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
  await expect
    .poll(() =>
      page
        .locator("#snowy")
        .evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.scrollHeight <= el.clientHeight,
        ),
    )
    .toBe(true);
  const finalCard = page.locator(".final-card");
  const checkUnlock = async (count) => {
    await expect(finalCard).toContainText(count + " / 3");
    await expect(finalCard.locator(".snowflake-slot.filled")).toHaveCount(
      count,
    );
    if (count < 3) await expect(button("secret")).toBeDisabled();
    else await expect(button("secret")).toBeEnabled();
    await expect(page.locator(".new-year-letter")).toHaveCount(0);
  };
  await expect(page.locator(".game-card")).toHaveCount(4);
  for (const id of ["play0", "play1", "gifts"])
    await expect(button(id)).toBeEnabled();
  await checkUnlock(0);
  await button("settings").tap();
  await button("motion").tap();
  await page.locator('[data-channel="bgm"]').fill("37");
  await page.reload();
  await page.keyboard.type("05062026");
  await button("settings").tap();
  await expect(page.locator('[data-channel="bgm"]')).toHaveValue("37");
  await expect(button("motion")).toContainText("Выкл");
  await page.keyboard.press("Escape");
  await button("gifts").tap();
  const memory = page.locator(".memory");
  const gift = (id) => page.locator(`[data-gift="${id}"]`);
  async function findGift(id, order, photo) {
    await gift(id).tap();
    await expect(memory.getByRole("heading")).toHaveText(
      `Воспоминание ${order} из 5`,
    );
    await expect(memory.locator("img")).toHaveAttribute(
      "src",
      `demo/art/memories/gift${photo}.jpg`,
    );
    await expect
      .poll(() => memory.locator("img").evaluate((image) => image.naturalWidth))
      .toBeGreaterThan(0);
    await expect(memory.locator("p")).not.toBeEmpty();
    await memory.getByRole("button", { name: "Закрыть" }).tap();
  }
  await findGift("armchair", 1, 5);
  await findGift("mantel", 2, 4);
  await button("home").tap();
  await checkUnlock(0);
  await page.reload();
  await page.keyboard.type("05062026");
  await button("gifts").tap();
  await expect(page.locator(".hunt output")).toHaveText("2/5");
  await findGift("armchair", 1, 5);
  await findGift("books", 3, 2);
  await findGift("tree", 4, 3);
  await findGift("top-shelf", 5, 1);
  await expect(page.locator(".wish")).toContainText("Снежинка получена");
  await expect(page.locator(".new-year-letter")).toHaveCount(0);
  await button("home").tap();
  await checkUnlock(1);
  await button("gifts").tap();
  await findGift("tree", 4, 3);
  await button("home").tap();
  await checkUnlock(1);

  const saveNeva = (levels, slot) =>
    page.evaluate(
      ({ levels, slot }) => {
        const quests = Object.fromEntries(
          levels.map((id) => [id, { status: "completed" }]),
        );
        localStorage.setItem(
          "rpgatlas_neva-grisha-masha-v1_save_" + slot,
          JSON.stringify({ ts: slot + 1, data: { quests } }),
        );
      },
      { levels, slot },
    );
  await saveNeva([1, 3, 4, 5], 0);
  await saveNeva([6], 1);
  await page.reload();
  await page.keyboard.type("05062026");
  await checkUnlock(1);
  for (const slot of [0, 1]) await saveNeva([1, 3, 4, 5, 6], slot);
  await page.reload();
  await page.keyboard.type("05062026");
  await checkUnlock(2);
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
  await checkUnlock(3);
  await page.reload();
  await page.keyboard.type("05062026");
  await checkUnlock(3);
  await button("secret").tap();
  await expect(
    page.getByRole("heading", { name: "С Новым годом, любимая!" }),
  ).toBeVisible();
  const letterBody = page.getByRole("region", { name: "Текст письма" });
  await expect(letterBody.locator("p")).toHaveCount(3);
  await letterBody.press("ArrowDown");
  await expect
    .poll(() => letterBody.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
  await expect(button("home")).toBeInViewport({ ratio: 1 });
  await button("home").tap();
  await checkUnlock(3);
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
  await expect(page.locator(".final-card")).toContainText("1 / 3");
  expect(errors).toEqual([]);
});

test("Desktop postcard animates, can be skipped, and respects reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/demo.html");
  await page.evaluate(() => {
    for (const key of [
      "story:gingerbread-house-v1",
      "story:neva-grisha-masha-v1",
      ...Array.from({ length: 4 }, (_, i) => `gift:${i + 1}.jpg`),
    ])
      localStorage.setItem("snowy-love-v1:" + key, "1");
  });
  await page.keyboard.type("05062026");
  const secret = page.locator('[data-id="secret"]');
  const letter = page.locator(".new-year-letter");
  await expect(secret).toBeDisabled();
  await page.locator('[data-id="gifts"]').click();
  await expect(page.locator(".hunt output")).toHaveText("4/5");
  await page.locator('[data-gift="armchair"]').press("Enter");
  await expect(page.locator(".memory h2")).toHaveText("Воспоминание 5 из 5");
  await page.keyboard.press("Escape");
  await expect(page.locator(".wish")).toBeVisible();
  await expect(letter).toHaveCount(0);
  await page.locator('[data-id="home"]').click();
  await expect(secret).toBeEnabled();
  await expect(letter).toHaveCount(0);
  await secret.click();
  await expect(page.locator(".flying-flake")).toHaveCount(3);
  await expect(letter).toBeHidden();
  await expect(page.locator(".envelope")).toHaveCSS("opacity", "1", {
    timeout: 6500,
  });
  await expect(letter).toBeVisible();
  await expect(letter).toContainText(
    "Я очень люблю тебя и рад встречать этот год именно с тобой!",
  );
  await page.keyboard.press("Escape");
  await secret.click();
  await page.keyboard.press("Escape");
  await expect(secret).toBeVisible();
  await secret.click();
  await page.getByRole("button", { name: "Сразу к открытке" }).click();
  await expect(letter).toBeVisible();

  await page.keyboard.press("Escape");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await secret.click();
  await expect(letter).toBeVisible();
  await expect(page.locator(".postcard-magic")).toBeHidden();
  expect(errors).toEqual([]);
});
