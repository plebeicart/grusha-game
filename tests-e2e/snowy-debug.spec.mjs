import { test, expect } from "@playwright/test";

test("Snowy Love scene previews are repeatable and leave the collection intact", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // A preview URL by itself still goes through the normal title screen.
  await page.goto("/demo.html?debugScene=kitchen-12");
  await expect(page.locator(".passcode")).toBeVisible();
  await page.keyboard.press("F2");
  await expect(page.locator(".debug-menu")).toHaveCount(0);
  await page.keyboard.type("05062026");
  const title = page.locator(".brand img");
  await expect(title).toBeVisible();
  await page.evaluate(() => {
    for (let slot = 0; slot < 4; slot++)
      localStorage.setItem(
        "rpgatlas_neva-grisha-masha-v1_save_" + slot,
        JSON.stringify({
          ts: slot + 1,
          data: { quests: { 1: { status: "completed" } } },
        }),
      );
    localStorage.setItem(
      "snowy-love-v1:gingerbread-house-v1:run",
      JSON.stringify({
        stage: 5,
        n: 0,
        shape: 1,
        marks: [[2, 102, 80, "#fff9ea"]],
        start: 0,
      }),
    );
    localStorage.setItem("snowy-love-v1:gingerbread-house-v1:time", "42");
  });
  const snapshot = () =>
    page.evaluate(() => Object.entries(localStorage).sort());
  const before = await snapshot();
  const menu = page.locator(".debug-menu");
  const frame = page.frameLocator(".debug-frame");
  await page.keyboard.press("F2");
  await expect(menu.locator("button")).toHaveCount(30);
  await page.keyboard.press("F2");
  await expect(menu).toHaveCount(0);

  const pick = (id) => menu.locator('[data-debug-scene="' + id + '"]').click();
  await page.keyboard.press("F2");
  await pick("phone");
  await expect(frame.locator('[data-scene="phone"] .device')).toBeVisible();
  const firstFrame = await page.locator(".debug-frame").elementHandle();
  await frame.locator(".device").click();
  await page.keyboard.press("F2");
  await expect(menu).toBeVisible();
  await pick("kitchen-9");
  expect(await firstFrame.evaluate((el) => el.isConnected)).toBe(false);
  await expect(frame.locator(".recipe")).toContainText("Отладочный просмотр", {
    timeout: 15000,
  });
  await page.locator("[data-debug-toggle]").click();
  await pick("kitchen-11");
  await frame.getByRole("button", { name: "Открыть подарок" }).click();
  await expect(frame.locator("article")).toContainText("С Новым годом");

  await page.locator("[data-debug-toggle]").click();
  await pick("free");
  await expect(frame.locator("#guide-location")).toHaveText("На Неве");
  await expect(
    frame.getByRole("button", { name: "Витя", exact: true }),
  ).toBeVisible();
  await frame.locator("body").evaluate(() => {
    window.Neva.badge(1);
    window.RPGATLAS_DEMO_AUTOSAVE();
  });
  await expect(frame.locator("#guide-badges")).toHaveText("0");
  await page.locator("[data-debug-toggle]").click();
  await pick("phone");
  await expect(frame.locator('[data-scene="phone"] .device')).toBeVisible();
  await page.locator("[data-debug-close]").click();
  await expect(title).toBeVisible();
  await expect(page.locator('[data-id="secret"]')).toBeDisabled();
  expect(await snapshot()).toEqual(before);
  expect(errors).toEqual([]);
});

test.describe("touch", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("Snowy Love opens the scrollable debug menu with five title taps", async ({
    page,
  }) => {
    await page.goto("/demo.html");
    await page.keyboard.type("05062026");
    const title = page.locator(".brand img");
    await expect(title).toBeVisible();
    for (let tap = 0; tap < 5; tap++) await title.tap();
    const menu = page.locator(".debug-menu");
    await expect(menu).toBeVisible();
    expect(
      await menu.evaluate(
        (el) =>
          el.scrollHeight > el.clientHeight && el.scrollWidth <= el.clientWidth,
      ),
    ).toBe(true);
    await menu.locator('[data-debug-scene="kitchen-12"]').tap();
    await expect(
      page.frameLocator(".debug-frame").locator("article"),
    ).toContainText("С Новым годом");
  });
});
