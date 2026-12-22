import { expect } from "e2e";

import { test, WEB } from "./postern.ts";

test(
  "Quoted thread search finds the same title with an accent inside a word",
  WEB,
  async ({ postern, app, screen }) => {
    const project = await postern.project("demo");
    await postern.open("/");
    await screen.getByRole("button", "New thread in demo", { exact: true }).first().waitFor();
    const composed = "Open résumé";
    const decomposed = "Open re\u0301sume\u0301";
    await postern.thread({ project, title: decomposed, messages: ["Start"] });
    const thread = await postern.thread({ project, title: composed, messages: ["Start"] });
    await postern.open(thread);

    await screen.getByRole("combobox", "Search threads").fill(`"${decomposed}"`);
    const results = screen.getByRole("listbox", "Thread search results");
    await results.getByText(composed, { exact: true }).waitFor();
    await app.screenshot("quoted-title-results");
    await expect(results.getByText(decomposed, { exact: true })).toBeVisible();
  },
);
