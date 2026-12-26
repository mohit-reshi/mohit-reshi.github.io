import { test, expect, type Page } from '@playwright/test';
import { skipIntro } from './helpers';

// Real wheel, touch and history input: these guard against scroll traps and lost positions, in every layout.
const y = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const settle = async (page: Page) => { let last = -1; for (let i = 0; i < 40; i++) { const v = await y(page); if (v === last) return v; last = v; await page.waitForTimeout(120); } return last; };
const ready = (page: Page) => page.waitForFunction(() => document.documentElement.classList.contains('lenis'));
const LAYOUTS = ['classic', 'index', 'model'] as const;

test.beforeEach(async ({ page }) => { await skipIntro(page); });

for (const layout of ['index', 'model'] as const) {
  test(`${layout}: the case panel scrolls with the wheel, the page behind it does not, and closing does not jump`, async ({ page }) => {
    await page.goto(`/?layout=${layout}`); await ready(page);
    const before = await y(page);
    const w = await page.evaluate(() => document.querySelector('.site-header')!.clientWidth);
    await page.evaluate(() => { const s = (JSON.parse(document.querySelector('#explorer-data')!.textContent!) as any).projects[0].slug; document.dispatchEvent(new CustomEvent('case:open', { detail: { slug: s } })); });
    await expect(page.locator('#case-panel')).toBeVisible(); await page.waitForTimeout(700);
    const box = (await page.locator('[data-case-scroll]').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(60); }
    await expect.poll(() => page.locator('[data-case-scroll]').evaluate((e) => e.scrollTop)).toBeGreaterThan(300);
    expect(await y(page)).toBe(before);
    expect(await page.evaluate(() => document.querySelector('.site-header')!.clientWidth)).toBe(w);
    await page.keyboard.press('Escape'); expect(await settle(page)).toBe(before);
  });
}

test('command palette results and the info panel scroll with the wheel', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 420 });
  await page.goto('/'); await ready(page);
  await page.keyboard.press('Control+k'); const list = page.locator('.palette__list'); await expect(list).toBeVisible(); await page.waitForTimeout(400);
  const b = (await list.boundingBox())!; await page.mouse.move(b.x + 80, b.y + b.height / 2); await page.mouse.wheel(0, 300);
  await expect.poll(() => list.evaluate((e) => e.scrollTop)).toBeGreaterThan(50);
  await page.keyboard.press('Escape');
  await page.locator('[data-open-info]').first().click(); const info = page.locator('#info-panel'); await expect(info).toBeVisible(); await page.waitForTimeout(700);
  await page.mouse.move(1000, 250); await page.mouse.wheel(0, 300);
  await expect.poll(() => info.evaluate((e) => Math.max(e.scrollTop, ...[...e.querySelectorAll('*')].map((c) => c.scrollTop)))).toBeGreaterThan(30);
});

test('going back returns to where you were, and a new page starts at the top', async ({ page }) => {
  await page.goto('/work/'); await ready(page);
  await page.mouse.move(600, 400); for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(60); }
  const was = await settle(page); expect(was).toBeGreaterThan(1200); await page.waitForTimeout(300);
  await page.evaluate(() => { const c = [...document.querySelectorAll<HTMLElement>('.card__link')].find((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight - 100 && r.bottom > 200; })!; c.click(); });
  await expect(page).toHaveURL(/\/work\/.+/); await page.waitForTimeout(1200); expect(await y(page)).toBe(0);
  await page.goBack(); await expect(page).toHaveURL(/\/work\/$/); await page.waitForTimeout(1500);
  expect(Math.abs((await y(page)) - was)).toBeLessThan(40);
});

test('reload keeps the position, and scrolling before the scripts are ready is not undone', async ({ page }) => {
  await page.goto('/work/'); await ready(page);
  await page.evaluate(() => window.scrollTo(0, 1500)); await page.waitForTimeout(400);
  await page.reload(); await ready(page); await page.waitForTimeout(800);
  expect(Math.abs((await y(page)) - 1500)).toBeLessThan(40);
});

test('leftover momentum does not move the next page', async ({ page }) => {
  await page.goto('/work/'); await ready(page); await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 3000); await page.waitForTimeout(80);
  await page.evaluate(() => document.querySelector<HTMLElement>('.nav a[href*="about"]')!.click());
  await expect(page).toHaveURL(/about/); await page.waitForTimeout(1200); expect(await y(page)).toBe(0);
});

test('switching layout starts the new layout at its top', async ({ page }) => {
  await page.goto('/'); await ready(page);
  for (const l of ['index', 'model', 'classic']) {
    await page.evaluate(() => window.scrollTo(0, 900)); await page.waitForTimeout(250);
    await page.locator(`[data-layout-set=${l}]`).click(); await page.waitForTimeout(400);
    expect(await y(page), l).toBe(0);
  }
});

test('model: the wheel scrolls the page past the diagram, Ctrl and wheel zooms it', async ({ page }) => {
  await page.goto('/?layout=model'); await ready(page); await page.waitForTimeout(700);
  const b = (await page.locator('[data-mv-viewport]').boundingBox())!; await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  const world = () => page.locator('[data-mv-viewport] > *').first().evaluate((e) => (e as HTMLElement).style.transform);
  const t0 = await world();
  await page.mouse.wheel(0, 200); await page.waitForTimeout(500);
  expect(await y(page)).toBeGreaterThan(20); expect(await world()).toBe(t0);
  await page.keyboard.down('Control'); await page.mouse.wheel(0, -200); await page.keyboard.up('Control'); await page.waitForTimeout(300);
  expect(await world()).not.toBe(t0);
});

test('model on a phone: a vertical swipe on the diagram scrolls the page', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); await skipIntro(page);
  await page.goto('/?layout=model'); await ready(page); await page.getByRole('button', { name: 'Diagram view' }).click(); await page.waitForTimeout(700);
  const cdp = await ctx.newCDPSession(page); const b = (await page.locator('[data-mv-viewport]').boundingBox())!;
  const x = Math.round(b.x + b.width / 2), from = 640; expect(from).toBeGreaterThan(b.y);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ty = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: ty }] });
  await touch('touchStart', from); for (let d = 20; d <= 200; d += 20) { await touch('touchMove', from - d); await page.waitForTimeout(16); } await touch('touchEnd');
  await page.waitForTimeout(400); expect(await y(page)).toBeGreaterThan(80); await ctx.close();
});

test('live lab: long code scrolls inside its box', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto('/live-lab/'); await ready(page); await page.locator('#ll-tab-code').click();
  const box = page.locator('.ll-codebox'); await box.scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
  let long = false;
  for (const s of await page.locator('.ll-snips button').all()) { await s.click(); if (await box.evaluate((e) => e.scrollHeight - e.clientHeight > 60)) { long = true; break; } }
  test.skip(!long, 'no snippet is taller than its box'); await box.evaluate((e) => { e.scrollTop = 0; }); await box.scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
  const b = (await box.boundingBox())!; await page.mouse.move(b.x + 200, b.y + Math.min(b.height / 2, 200)); await page.mouse.wheel(0, 200);
  await expect.poll(() => box.evaluate((e) => e.scrollTop)).toBeGreaterThan(40);
});

test('chapter links land below the sticky header', async ({ page }) => {
  await page.goto('/work/'); await page.goto((await page.locator('.card__link').first().getAttribute('href'))!); await ready(page);
  const chip = page.locator('.cs-nav a').nth(2); const id = (await chip.getAttribute('href'))!;
  await chip.click(); await page.waitForTimeout(400); expect(await settle(page)).toBeGreaterThan(300);
  const r = await page.evaluate((sel) => ({ t: document.querySelector(sel)!.getBoundingClientRect().top, h: document.querySelector('.site-header')!.getBoundingClientRect().bottom }), id);
  expect(r.t).toBeGreaterThanOrEqual(r.h - 2); expect(r.t).toBeLessThan(r.h + 160);
});

for (const layout of LAYOUTS) test(`${layout}: with reduced motion the page behind an open dialog stays put`, async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 700 } }); const page = await ctx.newPage(); await skipIntro(page);
  await page.goto(`/?layout=${layout}`); await page.waitForTimeout(500);
  await page.locator('[data-open-info]').first().click(); await page.waitForTimeout(500);
  await page.mouse.move(200, 400); await page.mouse.wheel(0, 500); await page.waitForTimeout(400); expect(await y(page)).toBe(0); await ctx.close();
});

test('a link inside the info panel opens a page that still scrolls', async ({ page }) => {
  await page.goto('/'); await ready(page); await page.locator('[data-open-info]').first().click();
  await page.locator('#info-panel a[href*="about"]').click(); await expect(page).toHaveURL(/about/); await page.waitForTimeout(900);
  await page.mouse.move(600, 400); await page.mouse.wheel(0, 300); await page.waitForTimeout(600); expect(await y(page)).toBeGreaterThan(100);
});

test('index: arrow keys at the end of the list scroll on to the rest of the page', async ({ page }) => {
  await page.goto('/?layout=index'); await ready(page); await page.locator('[data-ix-row]').last().focus(); const from = await settle(page);
  for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(80); }
  expect(await settle(page)).toBeGreaterThan(from);
});

test('phone: the header leaves on scroll down and returns on scroll up and on focus', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); await skipIntro(page);
  await page.goto('/'); await ready(page);
  const bottom = () => page.evaluate(() => Math.round(document.querySelector('.site-header')!.getBoundingClientRect().bottom));
  expect(await bottom()).toBeLessThanOrEqual(86);
  await page.evaluate(() => window.scrollTo(0, 900)); await expect.poll(bottom).toBeLessThanOrEqual(0);
  await page.evaluate(() => window.scrollTo(0, 800)); await expect.poll(bottom).toBeGreaterThan(70);
  await page.evaluate(() => window.scrollTo(0, 1000)); await expect.poll(bottom).toBeLessThanOrEqual(0);
  await page.locator('.nav a').first().focus(); await expect.poll(bottom).toBeGreaterThan(70);
  await ctx.close();
});

test('desktop: the header stays put', async ({ page }) => {
  await page.goto('/'); await ready(page); await page.evaluate(() => window.scrollTo(0, 900)); await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.querySelector('.site-header')!.getBoundingClientRect().top)).toBe(0);
});
