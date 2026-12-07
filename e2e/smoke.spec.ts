import { expect, test, type Page, type TestInfo } from "@playwright/test";

/** Desktop shows the assumptions in a sidebar; mobile opens them in a bottom sheet. */
async function panel(page: Page, info: TestInfo) {
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: /Assumptions/ }).click();
    return page.locator("dialog[open]");
  }
  return page.locator("#panel-desktop");
}

const headline = (page: Page) => page.getByTestId("headline-pct");

test("overview loads with the baseline answer and its explanation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Baseline");
  await expect(headline(page)).toHaveText("59.4%");
  await expect(page.getByText("is the biggest lever")).toBeVisible();
  await expect(page.getByRole("region", { name: "How the total adds up" })).toContainText("sets city size");
});

test("picking a scenario updates the numbers, the URL and history", async ({ page }, info) => {
  await page.goto("/");
  const p = await panel(page, info);
  await p.getByLabel("Scenario", { exact: true }).selectOption("lower-pasture");
  await expect(page).toHaveURL(/preset=lower-pasture/);
  await expect(headline(page)).toHaveText("49.4%");

  await page.reload();
  await expect(headline(page)).toHaveText("49.4%");

  const p2 = await panel(page, info);
  await p2.getByLabel("Scenario", { exact: true }).selectOption("forest-recovery");
  await expect(page).toHaveURL(/preset=forest-recovery/);
  await page.goBack();
  await expect(page).toHaveURL(/preset=lower-pasture/);
  await expect(headline(page)).toHaveText("49.4%");
});

test("typing a value updates the total and marks the scenario custom", async ({ page }, info) => {
  await page.goto("/");
  const p = await panel(page, info);
  const field = p.getByLabel("Grazing demand value");
  await field.fill("0");
  await field.press("Enter");
  await expect(headline(page)).toHaveText("39.3%");
  await expect(p.getByLabel("Scenario", { exact: true })).toHaveValue("custom");
});

test("an oversubscribed scenario warns instead of clipping", async ({ page }) => {
  await page.goto("/?v=1&cd=1.5&cy=0.7&pd=1.5&pp=0.7&ft=1.5");
  await expect(page.getByRole("alert").filter({ hasText: "more than Earth has" })).toBeVisible();
});

test("compare explains what each change contributes", async ({ page }) => {
  await page.goto("/?v=1&t=compare");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Compare scenarios");
  const why = page.getByRole("region", { name: "Why two scenarios differ" });
  await why.getByLabel("To").selectOption("lower-pasture");
  await expect(why).toContainText("Grazing demand");
  await expect(why).toContainText("1× → 0.5×");
  await expect(why).toContainText("−10 pts");
});

test("invalid URL values fall back safely", async ({ page }, info) => {
  await page.goto("/?v=1&fl=0&pph=abc");
  const p = await panel(page, info);
  await expect(p.getByLabel("Floors per tower value")).toHaveValue("1");
  await expect(p.getByLabel("People per home value")).toHaveValue("3.5");
});

test("method and map views render", async ({ page }) => {
  await page.goto("/?v=1&t=method");
  await expect(page.getByRole("region", { name: "Formulas" })).toContainText("max(homes and grounds");
  await page.goto("/?v=1&t=map");
  await expect(page.getByText(/Total land is 88\.5m km²/)).toBeVisible();
});

test("no view scrolls sideways", async ({ page }) => {
  for (const t of ["overview", "compare", "map", "method"]) {
    await page.goto(`/?v=1&t=${t}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(scroll, `${t} overflows`).toBeLessThanOrEqual(inner);
  }
});
