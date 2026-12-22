import { expect } from "e2e";

import { test, WEB } from "./postern.ts";

test(
  "An invalid host filter keeps the Issues page open",
  WEB,
  async ({ postern, app, browser }) => {
    await postern.project("demo");
    await postern.open("/issues?host=true");

    await app.screenshot("issues-invalid-host");
    await expect(browser.locator("h1")).toHaveText("Issues");
  },
);
