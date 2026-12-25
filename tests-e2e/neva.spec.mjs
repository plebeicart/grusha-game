import { test, expect } from "@playwright/test";
test("Neva phone, map choice, walking and autosave", async ({ page }) => {
  test.setTimeout(480000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/demo.html");
  await page.keyboard.type("05062026");
  await page.getByText("Начать игру", {exact:true}).click();
  await page.locator('[data-id="play0"]').click();
  await page
    .locator('[data-scene="phone"]')
    .getByRole("button", { name: "На следующий день" })
    .click();
  const dismiss = async () => {
    for (let i = 0; i < 80; i++) {
      const box = page.locator(".msgwin");
      if (await box.count()) {
        await page.keyboard.press("Enter");
        await page.waitForTimeout(100);
      } else break;
    }
  };
  // Let authored promenade beats and the call fire.
  for (let i = 0; i < 150; i++) {
    await dismiss();
    if (await page.locator('[data-scene="gps"]').count()) break;
    await page.waitForTimeout(250);
  }
  await page
    .locator('[data-scene="gps"]')
    .screenshot({ path: "test-results/neva-gps.png" });
  await page
    .locator('[data-scene="gps"]')
    .getByRole("button", { name: "3", exact: true })
    .click();
  await page
    .locator('[data-scene="gps"]')
    .getByRole("button", { name: "Дальше", exact: true })
    .click();
  for (let i = 0; i < 20; i++) {
    await dismiss();
    await page.waitForTimeout(100);
  }
  await expect(page.locator("#guide-badges")).toHaveText("2");
  await expect(page.locator("#guide-objective")).toContainText("Красный мост");
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("rpgatlas_neva-grisha-masha-v1_save_0"))
          .data.quests[2].status,
    ),
  ).toBe("active");

  const tap = async (x, y) => {
    const pos = await page.evaluate(
      ({ x, y }) => {
        const p = window.RPGATLAS_MP.localPlayer();
        const m = window.RPGATLAS_PROJECT.maps.find(
          (m) =>
            m.name === document.querySelector("#guide-location").textContent,
        );
        return {
          x: x + 0.5 - Math.max(0, Math.min(m.width - 16, p.rx - 7.5)),
          y: y + 0.5 - Math.max(0, Math.min(m.height - 12, p.ry - 5.5)),
        };
      },
      { x, y },
    );
    const r = await page.locator("#gamecanvas").boundingBox();
    await page.mouse.click(
      r.x + (pos.x * r.width) / 16,
      r.y + (pos.y * r.height) / 12,
    );
    await page.waitForTimeout(200);
    await page.waitForFunction(() => {
      const p = window.RPGATLAS_MP.localPlayer();
      return !p.moving && !p.route;
    });
  };
  const advance = async (scene) => {
    for (let i = 0; i < 600; i++) {
      if (await page.locator('[data-scene="' + scene + '"]').count()) {
        console.log("Scene", scene);
        return;
      }
      await dismiss();
      const next = page.locator(
        '[data-scene="cruise"] .buttons button, [data-scene="stop"] .buttons button, [data-scene="resume"] .buttons button',
      );
      if (await next.count()) await page.keyboard.press("Enter");
      await page.waitForTimeout(100);
    }
    throw Error("Scene not reached " + scene);
  };
  await tap(10, 8);
  await tap(13, 10);
  await tap(16, 14);
  // A patrolling NPC can interrupt a route. Reissue the destination after
  // the player stops, while the meeting is still the active objective.
  for (let attempt = 0; attempt < 5; attempt++) {
    if (await page.locator('[data-scene="fleet"]').count()) break;
    await tap(23, 14);
    await page.waitForTimeout(300);
  }
  await advance("fleet");
  await page.screenshot({ path: "test-results/neva-fleet.png" });
  await page
    .locator('[data-scene="fleet"]')
    .waitFor({ state: "hidden", timeout: 30000 });
  await dismiss();
  await page.waitForTimeout(500);
  await tap(27, 14);
  await expect(page.locator("#guide-location")).toHaveText("Гранитный спуск");
  await page.waitForTimeout(800);
  await tap(8, 9);
  await advance("board");
  await page
    .locator('[data-scene="board"]')
    .waitFor({ state: "hidden", timeout: 30000 });
  await expect(page.locator("#guide-location")).toHaveText("На Неве");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "test-results/neva-cinematic-deck.png" });
  const seated = await page.evaluate(() => window.RPGATLAS_MP.localPlayer());
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.RPGATLAS_MP.localPlayer().x)).toBe(
    seated.x,
  );
  await page.getByRole("button", { name: "Папа", exact: true }).click();
  await advance("waves");
  await page
    .locator('[data-scene="waves"]')
    .getByRole("button", { name: "В путь" })
    .click();
  await page.screenshot({ path: "test-results/neva-restored-waves.png" });
  await page
    .locator('[data-scene="waves"]')
    .getByRole("button", { name: "Дальше", exact: true })
    .click({ timeout: 80000 });
  await page.locator('[data-scene="stop"]').waitFor();
  await page.screenshot({ path: "test-results/neva-restored-lahta.png" });
  while (await page.locator('[data-scene="stop"]').count()) {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
  }
  await expect(page.locator("#guide-chapter")).toHaveText("5 · Приплыли", {
    timeout: 15000,
  });
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Мама", exact: true }).click();
  await advance("weeds");
  await page.screenshot({ path: "test-results/neva-weeds.png" });
  // Real outward drag with sustained tension, rather than click-to-remove.
  const canvas = await page
    .locator('[data-scene="weeds"] canvas')
    .boundingBox();
  await page.mouse.move(
    canvas.x + (canvas.width * 532) / 720,
    canvas.y + (canvas.height * 94) / 360,
  );
  await page.mouse.down();
  await page.mouse.move(
    canvas.x + (canvas.width * 650) / 720,
    canvas.y + (canvas.height * 30) / 360,
    { steps: 12 },
  );
  await expect(page.locator('[data-scene="weeds"] .meter')).toContainText(
    "Осталось 20",
    { timeout: 15000 },
  );
  await page.mouse.up();
  // One continuous hold unwinds the remaining strands across all layers.
  await page.getByRole("button", { name: "Снять", exact: true }).focus();
  await page.keyboard.down("Space");
  try {
    await expect(page.locator('[data-scene="weeds"] .meter')).toContainText(
      "Очищено 100%  •  Осталось 0",
      { timeout: 45000 },
    );
  } finally {
    await page.keyboard.up("Space");
  }
  await page
    .locator('[data-scene="weeds"]')
    .getByRole("button", { name: "Дальше", exact: true })
    .click();
  await advance("resume");
  while (await page.locator('[data-scene="resume"]').count()) {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1000);
  await expect(page.locator("#guide-chapter")).toHaveText("По рекам и каналам");
  await page.screenshot({ path: "test-results/neva-deck.png" });
  await expect.poll(() => page.evaluate(() => JSON.parse(
    localStorage.getItem("rpgatlas_neva-grisha-masha-v1_save_0"),
  )?.data?.quests?.[7]?.status)).toBe("active");
  await page.reload({ waitUntil: "domcontentloaded", timeout: 15000 });
  await expect(page.locator(".passcode")).toBeVisible();
  await page.keyboard.type("05062026");
  const resume = page.locator('#snowy [data-id="resume"]');
  await expect(resume).toBeEnabled();
  await resume.click();
  await expect(page.locator("#guide-location")).toHaveText("На Неве");
  await expect(page.locator("#guide-chapter")).toHaveText("По рекам и каналам");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "test-results/neva-mobile.png" });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  );
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});
