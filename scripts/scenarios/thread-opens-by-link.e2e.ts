import { expect } from "e2e";

import { test, WEB } from "./postern.ts";

test(
  "A seeded thread opens by its link and shows its history",
  WEB,
  async ({ postern, app, screen }) => {
    const project = await postern.project("demo");
    const thread = await postern.thread({
      project,
      title: "Earlier work",
      messages: ["first", "second"],
    });
    await postern.open(thread);

    await expect(screen.getByText("second fixture turn complete", { exact: false })).toBeVisible();
    await app.screenshot("thread");
  },
);
