import { test as setup } from "@playwright/test";

import { E2E_USER_EMAIL, E2E_USER_PASSWORD } from "./test-env.mjs";

setup("authenticate", async ({ page }) => {
  await page.goto("/signin");
  await page.getByPlaceholder("Email").fill(E2E_USER_EMAIL);
  await page.getByPlaceholder("Password").fill(E2E_USER_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("/", { timeout: 10_000 });
  await page.context().storageState({ path: "e2e/.auth.json" });
});
