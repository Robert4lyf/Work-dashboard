// A step half typed (on a project's page, or in a board card's Add step form) comes back after a
// reload or Android discarding the page, with the same place restored: Release H's keepPlace.
const { test, expect } = require('./fixtures');

const stepsOf = async (app, text) =>
  (await app.state()).quests.find(q => q.text === text).children.map(n => n.text);

test('a step half typed on a project page comes back after a reload, once', async ({ app, page }) => {
  await app.open();
  await app.addQuest('Alpha');
  await app.openQuest('Alpha');
  await page.fill('#sin', 'Call the supplier');
  await page.reload({ keepPlace: true });
  await expect(page.locator('#sin')).toHaveValue('Call the supplier');
  expect(await stepsOf(app, 'Alpha')).toEqual([]);
  await page.press('#sin', 'Enter');
  expect(await stepsOf(app, 'Alpha')).toEqual(['Call the supplier']);
  await expect(page.locator('#sin')).toHaveValue('');
  // (added: it doesn't come back a second time)
  await page.reload({ keepPlace: true });
  await expect(page.locator('#sin')).toHaveValue('');
  expect(await stepsOf(app, 'Alpha')).toEqual(['Call the supplier']);
});

test('a step half typed on a board card comes back with its form open, on the right project', async ({
  app,
  page,
}) => {
  await app.open();
  await app.addQuest('Alpha');
  await app.addQuest('Beta');
  await page.getByRole('button', { name: 'Add step to Beta' }).click();
  await page.getByRole('textbox', { name: 'New step' }).fill('Book the room');
  await page.reload({ keepPlace: true });
  const box = page.getByRole('textbox', { name: 'New step' });
  await expect(box).toHaveCount(1);
  await expect(box).toHaveValue('Book the room');
  await expect(page.locator('.project-card', { hasText: 'Beta' }).locator('.project-add')).toHaveCount(1);
  await box.press('Enter');
  expect(await stepsOf(app, 'Beta')).toEqual(['Book the room']);
  expect(await stepsOf(app, 'Alpha')).toEqual([]);
  await page.reload({ keepPlace: true });
  await expect(page.getByRole('textbox', { name: 'New step' })).toHaveCount(0);
});

test('a draft is dropped, quietly, when its project is gone or the app opens afresh', async ({
  app,
  page,
}) => {
  await app.open();
  await app.addQuest('Alpha');
  await app.addQuest('Beta');
  await page.getByRole('button', { name: 'Add step to Beta' }).click();
  await page.getByRole('textbox', { name: 'New step' }).fill('Orphan');
  await app.setState(s => (s.quests = s.quests.filter(q => q.text !== 'Beta')));
  await page.reload({ keepPlace: true });
  await expect(page.getByRole('textbox', { name: 'New step' })).toHaveCount(0);
  // (a fresh open, not a reload of the same tab: starts clean)
  await page.getByRole('button', { name: 'Add step to Alpha' }).click();
  await page.getByRole('textbox', { name: 'New step' }).fill('Not kept');
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'New step' })).toHaveCount(0);
  expect(await stepsOf(app, 'Alpha')).toEqual([]);
});
