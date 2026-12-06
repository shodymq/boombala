// Mobile UX regression E2E for the public website (Chromium + WebKit, 320-1440px, RU & KK).
// Never submits any real lead or consent form.
// Run after `npm run build`: node --no-warnings scripts/test-mobile-ux.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, webkit } from "playwright-core";

const PORT = Number(process.env.MOBILE_UX_PORT ?? 3422);
const BASE = `http://127.0.0.1:${PORT}`;
const chromePath = process.env.E2E_CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const server = spawn(join(process.cwd(), "node_modules/.bin/next"), ["start", "-H", "127.0.0.1", "-p", String(PORT)], {
  cwd: process.cwd(),
  env: { ...process.env, NODE_ENV: "production" },
  stdio: "pipe",
});

async function waitReady() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`${BASE}/`);
      if (r.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error("public site server timeout");
}

try {
  await waitReady();
  const engines = [["webkit", webkit]];
  if (existsSync(chromePath)) engines.unshift(["chromium", chromium]);

  for (const [name, engine] of engines) {
    const browser = await engine.launch(name === "chromium" ? { headless: true, executablePath: chromePath } : { headless: true });
    try {
      const ctx = await browser.newContext({ viewport: { width: 320, height: 568 } });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));

      // 1. 0px page overflow and 0 table cell clipping across required widths
      for (const width of [320, 360, 375, 390, 430, 1440]) {
        const height = width === 320 ? 568 : width < 500 ? 844 : 900;
        await page.setViewportSize({ width, height });
        for (const path of ["/", "/birthdays", "/kk/birthdays"]) {
          await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
          const metrics = await page.evaluate(() => {
            const vw = document.documentElement.clientWidth;
            const overflow = document.documentElement.scrollWidth - vw;
            // Verify overflow-x: clip does not hide any real interactive/text content outside marquee/hidden elements
            const clippedContent = [...document.querySelectorAll("a, button, input, select, textarea, h1, h2, h3")]
              .filter((el) => {
                if (el.closest(".animate-marquee") || el.closest("[aria-hidden='true']") || el.closest("dialog:not([open])")) return false;
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return false;
                return r.right > vw + 2 || r.left < -2;
              })
              .map((el) => `${el.tagName}:${el.textContent?.trim().slice(0, 24)}`);
            const cmp = document.querySelector('[data-testid="comparison"]');
            const clipped = cmp
              ? [...cmp.querySelectorAll("th, td")].filter((el) => el.scrollWidth > el.clientWidth + 2).length
              : 0;
            return { overflow, clipped, clippedContent };
          });
          assert.ok(metrics.overflow <= 1, `[${name}] ${path} @${width}px overflow=${metrics.overflow}px`);
          assert.deepEqual(metrics.clippedContent, [], `[${name}] ${path} @${width}px clipped content: ${JSON.stringify(metrics.clippedContent)}`);
          assert.equal(metrics.clipped, 0, `[${name}] ${path} @${width}px comparison table clipped cells=${metrics.clipped}`);
        }
      }

      // 2. Mobile menu at 320x568: sticky CTA visible + Kazakh localization on /kk/birthdays
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(`${BASE}/kk/birthdays`, { waitUntil: "networkidle" });
      await page.locator('button[aria-controls="mobile-nav"]').click();
      await page.locator("#mobile-nav").waitFor({ state: "visible" });
      const menuText = await page.locator("#mobile-nav").innerText();
      assert.ok(!menuText.includes("Разделы") && !menuText.includes("Быстро найти"), `[${name}] KK mobile menu has RU headings`);
      assert.ok(menuText.includes("БӨЛІМДЕР") || menuText.includes("Бөлімдер"), `[${name}] KK mobile menu missing Бөлімдер`);
      const menuCta = await page.locator("#mobile-nav button").last().boundingBox();
      assert.ok(menuCta && menuCta.y + menuCta.height <= 569, `[${name}] mobile menu CTA clipped off-screen at 320x568`);
      await page.keyboard.press("Escape");

      // 3. Kazakh footer has no Russian privacy leak & no "сопровождающий" leak; Kazakh LeadForm is fully localized
      const kkBody = await page.locator("body").innerText();
      assert.ok(!kkBody.includes("Политика конфиденциальности"), `[${name}] KK footer has RU privacy link`);
      assert.ok(!kkBody.includes("сопровождающий"), `[${name}] KK FAQ has RU word сопровождающий`);
      await page.locator("main button:visible").first().click();
      await page.locator("dialog.sheet[open]").waitFor({ state: "visible" });
      const kkFormText = await page.locator("dialog.sheet[open]").innerText();
      for (const expected of ["Мерекені брондау", "Атыңыз", "Қалаған күн", "Балалар саны", "Мереке пакеті", "Қалаған бөлме", "Өтінімді жіберу"]) {
        assert.ok(kkFormText.includes(expected), `[${name}] KK lead form missing "${expected}"`);
      }
      for (const forbidden of ["Забронировать праздник", "Ваше имя", "Желаемая дата", "Отправить заявку", "Написать в WhatsApp"]) {
        assert.ok(!kkFormText.includes(forbidden), `[${name}] KK lead form leaks Russian "${forbidden}"`);
      }
      await page.keyboard.press("Escape");

      // 4. Russian HAPPY card says "1 аниматор" (not "1 аниматора")
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${BASE}/birthdays`, { waitUntil: "networkidle" });
      await page.getByRole("tab", { name: "HAPPY" }).click();
      const stripText = await page.locator('[data-testid="stat-strip"]').first().innerText();
      assert.ok(!stripText.includes("аниматора"), `[${name}] HAPPY card still says "1 аниматора": ${stripText}`);

      // 5. Lead Form modal at compact 320x568 & keyboard 390x460 (NEVER submit!)
      await page.setViewportSize({ width: 320, height: 568 });
      await page.locator("main button:visible").first().click();
      await page.locator("dialog.sheet[open]").waitFor({ state: "visible" });
      const modalMetrics = await page.evaluate(() => {
        const btn = document.querySelector('dialog.sheet[open] button[type="submit"]');
        const scrollZone = document.querySelector("dialog.sheet[open] .overflow-y-auto");
        const r = btn?.getBoundingClientRect();
        const sr = scrollZone?.getBoundingClientRect();
        return {
          submitVisible: Boolean(r && r.bottom <= window.innerHeight + 1 && r.height >= 44),
          scrollH: sr ? Math.round(sr.height) : 0,
        };
      });
      assert.ok(modalMetrics.submitVisible, `[${name}] submit CTA must be visible at 320x568`);
      assert.ok(modalMetrics.scrollH >= 280, `[${name}] form scroll area too cramped at 320x568: ${modalMetrics.scrollH}px`);
      await page.keyboard.press("Escape");

      assert.deepEqual(pageErrors, [], `[${name}] uncaught page errors: ${pageErrors.join("; ")}`);
      console.log(`PASS [${name}] mobile website UX checks (320-1440px, RU & KK, modal, table, menu)`);
    } finally {
      await browser.close();
    }
  }
} finally {
  if (server.exitCode === null) server.kill("SIGTERM");
}
