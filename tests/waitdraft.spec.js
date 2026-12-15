// "Waiting on someone?" details typed on a project's page, before Set waiting, are kept for this
// tab: through leaving the page, switching projects and a reload. Never shown on another project,
// and gone once saved (or emptied), so a resolved item doesn't bring them back.
const { test, expect } = require('./fixtures');

const fields = page =>
  page.evaluate(() => ['#wwho', '#wnote', '#wdue'].map(s => document.querySelector(s)?.value ?? null));
const open = page => page.evaluate(() => document.querySelector('#waitd')?.open);

for (const [name, size] of [
  ['phone', { width: 390, height: 844 }],
  ['desktop', { width: 1440, height: 900 }],
]) {
  test(`waiting details typed on a project page survive leaving it, switching and a reload (${name})`, async ({
    app,
    page,
  }) => {
    await page.setViewportSize(size);
    await app.open();
    await app.addQuest('Alpha');
    await app.addQuest('Beta');
    await app.openQuest('Alpha');
    await page.evaluate(() => (document.querySelector('#waitd').open = true));
    await page.fill('#wwho', 'Sam');
    await page.fill('#wnote', 'Quote for printing');
    await page.fill('#wdue', '2030-01-02');
    const typed = ['Sam', 'Quote for printing', '2030-01-02'];
    await page.click('nav [data-v=inbox]');
    await app.openQuest('Alpha');
    expect(await fields(page)).toEqual(typed);
    expect(await open(page)).toBe(true);
    // (another project never shows it)
    await app.openQuest('Beta');
    expect(await fields(page)).toEqual(['', '', '']);
    await app.openQuest('Alpha');
    expect(await fields(page)).toEqual(typed);
    await page.reload({ keepPlace: true });
    expect(await fields(page)).toEqual(typed);
    expect(await open(page)).toBe(true);
    // (saved: a waiting step is added, once, and the draft doesn't come back)
    await page.click('[data-waitsave]');
    const steps = async () =>
      (await app.state()).quests.find(q => q.text === 'Alpha').children.filter(c => c.wait);
    expect((await steps()).map(c => [c.text, c.wait.who, c.wait.due])).toEqual([
      ['Quote for printing', 'Sam', '2030-01-02'],
    ]);
    expect(await fields(page)).toEqual(['', '', '']);
    await page.reload({ keepPlace: true });
    expect(await fields(page)).toEqual(['', '', '']);
    expect(await steps()).toHaveLength(1);
  });
}

test('emptying the waiting details clears the draft', async ({ app, page }) => {
  await app.open();
  await app.addQuest('Alpha');
  await app.openQuest('Alpha');
  await page.evaluate(() => (document.querySelector('#waitd').open = true));
  await page.fill('#wwho', 'Sam');
  await page.fill('#wwho', '');
  await page.reload({ keepPlace: true });
  expect(await fields(page)).toEqual(['', '', '']);
  expect(await open(page)).toBe(false);
});
