const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');

test('all current routes render without runtime errors', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('requestfailed', request => errors.push(request.url() + ': ' + request.failure()?.errorText));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });

  await page.goto('/');
  await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
  const data = await page.evaluate(() => {
    const d = window.ALLIANCE_DATA;
    const event = d.events.at(-1);
    const player = d.players.find(p => p.events?.length >= 3) || d.players[0];
    return { eventId: event.id, eventName: event.name, playerId: player.id, playerName: player.currentName, eventCount: d.events.length };
  });
  const routes = [
    ['dashboard', '#dashboard', 'Alliance Mobilization', '#dashboardTopTable'],
    ['events', '#events', 'Events', null],
    ['events-beta', '#events-beta', 'Events Beta', '#eventInsights'],
    ['event-detail', '#event/' + encodeURIComponent(data.eventId), data.eventName, '#eventPlayersTable'],
    ['event-detail-beta', '#event-beta/' + encodeURIComponent(data.eventId), data.eventName + ' Beta', '#eventPlayersTable'],
    ['players', '#players', 'Players', '#playersTable'],
    ['player-profile', '#player/' + encodeURIComponent(data.playerId), data.playerName, '#playerEventsTable'],
    ['signals', '#signals', 'Signals', data.eventCount >= 4 ? '#signalTable' : null],
  ];
  const output = path.join('screenshots', testInfo.project.name);
  await fs.mkdir(output, { recursive: true });

  for (const [name, hash, heading, selector] of routes) {
    await test.step(name, async () => {
      await page.goto('/' + hash);
      await expect(page.locator('#app h1')).toHaveText(heading);
      if (selector) await expect(page.locator(selector)).toBeVisible();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await page.screenshot({ path: path.join(output, name + '.png'), fullPage: true, animations: 'disabled' });
      const overflow = await page.evaluate(() => ({
        document: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth
      }));
      // Collect all routes even if an existing layout issue is detected.
      expect.soft(overflow.document, name + ': horizontal page overflow').toBeLessThanOrEqual(overflow.viewport + 2);
    });
  }
  expect(errors, 'Browser errors across tested routes').toEqual([]);
});

test('navigation and shared event distribution controls', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#app h1')).toHaveText('Alliance Mobilization');
  const menu = page.locator('#mobileMenuButton');
  if (await menu.isVisible()) await menu.click();
  await page.locator('[data-view="events-beta"]').click();
  await expect(page.locator('#app h1')).toHaveText('Events Beta');
  const distribution = page.locator('#eventInsights');
  await distribution.getByRole('button', { name: 'Points', exact: true }).click();
  await expect(distribution.getByRole('button', { name: 'Points', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(distribution).toContainText('Share of reconstructed valid points');
  const eventId = await page.evaluate(() => window.ALLIANCE_DATA.events.at(-1).id);
  await page.goto('/#event-beta/' + encodeURIComponent(eventId));
  const analysis = page.locator('details').filter({ has: page.locator('#eventDetailDistribution') });
  await analysis.locator('summary').click();
  const detail = page.locator('#eventDetailDistribution');
  await expect(detail).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Entries', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await detail.getByRole('button', { name: 'Points', exact: true }).click();
  await expect(detail).toContainText('Share of reconstructed valid points');
  await page.getByRole('button', { name: 'Below requirement', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Below requirement', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#eventPlayersTable tbody tr[data-below-requirement="false"]:visible')).toHaveCount(0);
  expect(errors).toEqual([]);
});
