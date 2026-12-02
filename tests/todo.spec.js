// @ts-check
const { test, expect } = require("@playwright/test");

// The same messages as the affirmations list in script.js
const AFFIRMATIONS = [
  "You showed up for yourself today.",
  "Small steps add up to big things.",
  "You did what you said you would. That's powerful.",
  "Look at you go! Be proud of yourself.",
  "Progress, not perfection, and you made progress.",
  "You've earned a break. Enjoy it!",
  "Your future self is thanking you right now.",
  "You're more capable than you think.",
  "One list at a time, you're building great habits.",
  "Today, you kept a promise to yourself.",
  "You are doing the work, and it shows.",
  "You are a task-completing machine!",
  "You are a rockstar of productivity.",
];

// Small helpers so each test reads like what a user does
async function addTask(page, text) {
  await page.getByLabel("New task").fill(text);
  await page.getByRole("button", { name: "Add" }).click();
}

const taskList = (page) => page.getByRole("list", { name: "Tasks" });
const tasks = (page) => taskList(page).getByRole("listitem");
const counter = (page) => page.locator("#task-counter");
const celebration = (page) => page.locator("#celebration");
const confetti = (page) => page.locator(".confetti");

// Every test starts on a fresh page with empty localStorage
test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("adding a task puts it in the list", async ({ page }) => {
  await addTask(page, "Buy milk");

  await expect(tasks(page)).toHaveCount(1);
  await expect(tasks(page).first()).toContainText("Buy milk");
  await expect(page.getByLabel("New task")).toHaveValue("");
  await expect(page.getByLabel("New task")).toBeFocused();
  await expect(counter(page)).toHaveText("0 of 1 done");
});

test("an empty task is ignored", async ({ page }) => {
  await addTask(page, "");
  await addTask(page, "   ");

  await expect(tasks(page)).toHaveCount(0);
  await expect(counter(page)).toHaveText("No tasks yet");
});

test("ticking a task updates the counter", async ({ page }) => {
  await addTask(page, "Buy milk");
  await addTask(page, "Walk the dog");

  const milkCheckbox = page.getByRole("checkbox", { name: 'Mark "Buy milk" as done' });

  await milkCheckbox.check();
  await expect(counter(page)).toHaveText("1 of 2 done");

  await milkCheckbox.uncheck();
  await expect(counter(page)).toHaveText("0 of 2 done");
});

test("deleting a task removes it", async ({ page }) => {
  await addTask(page, "Buy milk");
  await addTask(page, "Walk the dog");

  await page.getByRole("button", { name: 'Delete "Buy milk"' }).click();

  await expect(tasks(page)).toHaveCount(1);
  await expect(tasks(page).first()).toContainText("Walk the dog");
  await expect(counter(page)).toHaveText("0 of 1 done");
});

test("tasks are still there after a reload", async ({ page }) => {
  await addTask(page, "Buy milk");
  await addTask(page, "Walk the dog");
  await page.getByRole("checkbox", { name: 'Mark "Buy milk" as done' }).check();

  await page.reload();

  await expect(tasks(page)).toHaveCount(2);
  await expect(tasks(page).nth(0)).toContainText("Buy milk");
  await expect(tasks(page).nth(1)).toContainText("Walk the dog");
  await expect(page.getByRole("checkbox", { name: 'Mark "Buy milk" as done' })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: 'Mark "Walk the dog" as done' })).not.toBeChecked();
  await expect(counter(page)).toHaveText("1 of 2 done");
});

test("dark mode is remembered after a reload", async ({ page }) => {
  const body = page.locator("body");

  await page.getByRole("button", { name: "🌙 Dark" }).click();
  await expect(body).toHaveClass(/\bdark\b/);
  await expect(page.locator("#theme-toggle")).toHaveText("☀️ Light");

  await page.reload();
  await expect(body).toHaveClass(/\bdark\b/);
  await expect(page.locator("#theme-toggle")).toHaveText("☀️ Light");

  // Switching back to light is remembered too
  await page.getByRole("button", { name: "☀️ Light" }).click();
  await page.reload();
  await expect(body).not.toHaveClass(/\bdark\b/);
  await expect(page.locator("#theme-toggle")).toHaveText("🌙 Dark");
});

test("'All done' message appears when every task is ticked", async ({ page }) => {
  await addTask(page, "Buy milk");
  await addTask(page, "Walk the dog");
  await expect(celebration(page)).toBeHidden();

  await page.getByRole("checkbox", { name: 'Mark "Buy milk" as done' }).check();
  await expect(celebration(page)).toBeHidden();

  await page.getByRole("checkbox", { name: 'Mark "Walk the dog" as done' }).check();

  await expect(celebration(page)).toBeVisible();
  await expect(celebration(page)).toContainText("All done! 🎉");
  const affirmation = await page.locator("#affirmation").textContent();
  expect(AFFIRMATIONS).toContain(affirmation);
  await expect(confetti(page).first()).toBeAttached();
});

test("a finished list shows 'All done' on load without confetti, and confetti plays when the user finishes it again", async ({ page }) => {
  // Save two finished tasks, then load the page fresh
  await page.evaluate(() => {
    localStorage.setItem(
      "tasks",
      JSON.stringify([
        { text: "Buy milk", done: true },
        { text: "Walk the dog", done: true },
      ])
    );
  });
  await page.reload();

  await expect(tasks(page)).toHaveCount(2);

  // Count once, straight away. (A retrying check could wait for the app's
  // 5-second clean-up to remove the confetti and pass by accident.)
  expect(await confetti(page).count()).toBe(0);

  // The "All done!" box still shows, with a real affirmation
  await expect(celebration(page)).toBeVisible();
  await expect(celebration(page)).toContainText("All done! 🎉");
  const affirmation = await page.locator("#affirmation").textContent();
  expect(AFFIRMATIONS).toContain(affirmation);

  // When the user unticks and re-ticks the last task, confetti plays
  const milkCheckbox = page.getByRole("checkbox", { name: 'Mark "Buy milk" as done' });
  await milkCheckbox.uncheck();
  await expect(celebration(page)).toBeHidden();
  await milkCheckbox.check();
  await expect(celebration(page)).toBeVisible();
  await expect(confetti(page).first()).toBeAttached();
});
