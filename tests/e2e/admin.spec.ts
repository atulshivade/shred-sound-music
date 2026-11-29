import {
  test,
  expect,
  signIn,
  TEACHER,
  STUDENT_ALEX,
  collectConsoleErrors,
} from "./fixtures";

test.describe("Teacher (admin) flows", () => {
  test("teacher lands on the dashboard with houses, stats and the approval queue", async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await signIn(page, TEACHER);
    await page.waitForURL((url) => new URL(url.toString()).pathname === "/admin");
    await expect(page.getByRole("heading", { name: /teacher dashboard/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /house championship/i })).toBeVisible();
    await expect(page.getByText(/total students/i).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /waiting for approval/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /upload video/i }).first()).toBeVisible();
    expect(errors().filter((e) => !/preload|hydration|favicon/i.test(e))).toEqual([]);
  });

  test("bottom nav reaches every teacher section", async ({ page }) => {
    await signIn(page, TEACHER);
    const nav = page.getByRole("navigation", { name: /teacher/i });
    for (const [label, heading] of [
      ["Students", /my students/i],
      ["Challenges", /^challenges$/i],
      ["Learn", /^learn$/i],
      ["Insights", /^insights$/i],
      ["Home", /teacher dashboard/i],
    ] as const) {
      await nav.getByRole("link", { name: label }).click();
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    }
  });

  test("student profile shows quick actions and awards points", async ({ page }) => {
    await signIn(page, TEACHER);
    await page.goto("/admin/students");
    const row = page.getByTestId("student-row").first();
    await expect(row).toBeVisible();
    await row.click();
    await expect(page.getByRole("heading", { name: /student profile/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /quick actions/i })).toBeVisible();

    await page.getByRole("button", { name: /add points/i }).click();
    const dialog = page.getByRole("dialog", { name: /add points/i });
    await dialog.getByRole("radio", { name: "+5", exact: true }).click();
    await dialog.getByLabel(/reason/i).fill("Playwright award");
    await dialog.getByRole("button", { name: /add points/i }).click();
    await expect(page.getByText(/\+5 points for/i)).toBeVisible();

    await page.getByRole("link", { name: "Rewards" }).click();
    await expect(page.getByText("Playwright award").first()).toBeVisible();
  });

  test("levels page renders the six-level journey", async ({ page }) => {
    await signIn(page, TEACHER);
    await page.goto("/admin/levels");
    await expect(page.getByText(/level up your music journey/i)).toBeVisible();
    await expect(page.getByTestId("journey-level")).toHaveCount(6);
  });

  test.describe("Challenges", () => {
    test("create, pause, resume and delete a challenge", async ({ page }) => {
      await signIn(page, TEACHER);
      await page.goto("/admin/challenges?create=1");
      const dialog = page.getByRole("dialog", { name: /create challenge/i });
      await expect(dialog).toBeVisible();

      const title = `PW challenge ${Date.now()}`.slice(0, 60);
      await dialog.getByLabel(/challenge title/i).fill(title);
      await dialog
        .getByLabel(/description/i)
        .fill("Created by the Playwright suite to verify the teacher create flow.");
      await dialog.getByRole("radio", { name: /audio/i }).click();
      await dialog.getByRole("button", { name: /create challenge/i }).click();
      await expect(page.getByText("Challenge published")).toBeVisible();
      await expect(dialog).toBeHidden();

      const card = page.getByTestId("teacher-challenge").filter({ hasText: title });
      await expect(card).toBeVisible();
      await card.getByRole("button", { name: /pause/i }).click();
      await expect(card.getByText("Paused")).toBeVisible();
      await card.getByRole("button", { name: /resume/i }).click();
      await expect(card.getByRole("button", { name: /pause/i })).toBeVisible();

      page.once("dialog", (d) => d.accept());
      await card.getByRole("button", { name: /delete/i }).click();
      await expect(page.getByText("Challenge deleted")).toBeVisible();
      await expect(card).toHaveCount(0);
    });

    test("a too-short description is rejected with a message, not a crash", async ({ page }) => {
      await signIn(page, TEACHER);
      await page.goto("/admin/challenges?create=1");
      const dialog = page.getByRole("dialog", { name: /create challenge/i });
      await dialog.getByLabel(/challenge title/i).fill("Valid title");
      await dialog.getByLabel(/description/i).fill("short");
      await dialog.getByRole("button", { name: /create challenge/i }).click();
      await expect(page.getByText(/meaningful brief/i).first()).toBeVisible();
      await expect(dialog).toBeVisible();
      await expect(page.getByText(/internal server error/i)).toHaveCount(0);
    });

    test("a challenge for selected students is hidden from everyone else", async ({ page, browser }) => {
      await signIn(page, TEACHER);
      await page.goto("/admin/challenges?create=1");
      const dialog = page.getByRole("dialog", { name: /create challenge/i });
      const title = `PW riya only ${Date.now()}`.slice(0, 60);
      await dialog.getByLabel(/challenge title/i).fill(title);
      await dialog.getByLabel(/description/i).fill("Only Riya should be able to see this challenge.");
      await dialog.getByLabel("Selected Students").check();
      await dialog.getByLabel(/search students/i).fill("Riya");
      await dialog.getByRole("checkbox", { name: /riya/i }).check();
      await dialog.getByRole("button", { name: /create challenge/i }).click();
      await expect(page.getByText("Challenge published")).toBeVisible();

      const alex = await browser.newContext();
      const alexPage = await alex.newPage();
      await signIn(alexPage, STUDENT_ALEX);
      await alexPage.goto("/challenges");
      await expect(alexPage.getByRole("heading", { name: /active challenges/i })).toBeVisible();
      await expect(alexPage.getByText(title)).toHaveCount(0);
      await alex.close();

      const card = page.getByTestId("teacher-challenge").filter({ hasText: title });
      page.once("dialog", (d) => d.accept());
      await card.getByRole("button", { name: /delete/i }).click();
      await expect(card).toHaveCount(0);
    });
  });

  test("learn library lists seeded lessons and opens the upload dialog", async ({ page }) => {
    await signIn(page, TEACHER);
    await page.goto("/admin/learn");
    await expect(page.getByRole("heading", { name: /choose your level/i })).toBeVisible();
    await expect(page.getByTestId("lesson-row").first()).toBeVisible();
    await page.getByRole("button", { name: /upload learn video/i }).click();
    await expect(page.getByRole("dialog", { name: /upload new lesson/i })).toBeVisible();
  });

  test("insights shows the overview, houses and leaderboard", async ({ page }) => {
    await signIn(page, TEACHER);
    await page.goto("/admin/insights?range=6");
    await expect(page.getByRole("heading", { name: /progress overview/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /house championship/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /leaderboard/i })).toBeVisible();
  });

  test("/admin/evaluate exposes verify and crown actions", async ({ page }) => {
    await signIn(page, TEACHER);
    await page.goto("/admin/evaluate");
    await page.getByRole("tab", { name: /published/i }).click();
    await expect(page.getByRole("button", { name: /verify/i }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /crown best/i }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /add feedback/i }).first()).toBeVisible();
  });

  test("Test Agent exposes one-click diagnostics and full-suite controls", async ({ page }) => {
    await signIn(page, TEACHER);
    await page.goto("/admin/health");
    await expect(page.getByRole("heading", { name: /test agent/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /run safety checks/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /run all test cases/i })).toBeVisible();
    await page.getByRole("button", { name: /run safety checks/i }).click();
    await expect(page.getByText(/\d+ passed, \d+ failed/i)).toBeVisible({ timeout: 45_000 });
    const connectivity = page.getByRole("listitem").filter({ hasText: "smoke.db.ping" });
    await expect(connectivity.getByText("Database connectivity")).toBeVisible({ timeout: 15_000 });
    await expect(connectivity.getByText("passed")).toBeVisible();
  });
});
