#!/usr/bin/env node
// Catalog keys are hashes of the English text, so renaming the product orphans every translation
// that mentions it. `save` copies the catalogs; after `gt generate` has written the new keys,
// `restore` puts the saved translations back under them, matched by their English text.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

const [mode, root, store] = process.argv.slice(2);
const apps = ["apps/web", "apps/desktop"];
const read = (file) => JSON.parse(NodeFS.readFileSync(file, "utf8"));

for (const app of apps) {
  const live = NodePath.join(root, app, "src/i18n/translations");
  const saved = NodePath.join(store, app);
  if (mode === "save") {
    NodeFS.cpSync(live, saved, { recursive: true });
    continue;
  }
  const keysByText = new Map();
  for (const [key, text] of Object.entries(read(NodePath.join(saved, "en.json")))) {
    const id = JSON.stringify(text);
    keysByText.set(id, [...(keysByText.get(id) ?? []), key]);
  }
  const english = read(NodePath.join(live, "en.json"));
  const savedEnglish = read(NodePath.join(saved, "en.json"));
  const oldKey = new Map();
  for (const [key, text] of Object.entries(english)) {
    if (key in savedEnglish) continue;
    // Entries that share their English (they differ by context) keep their relative order.
    const match = keysByText.get(JSON.stringify(text))?.find((old) => !(old in english));
    if (match === undefined) continue;
    oldKey.set(key, match);
    keysByText.set(
      JSON.stringify(text),
      keysByText.get(JSON.stringify(text)).filter((old) => old !== match),
    );
  }
  for (const name of NodeFS.readdirSync(live)) {
    if (!name.endsWith(".json") || name === "en.json") continue;
    const before = read(NodePath.join(saved, name));
    const after = read(NodePath.join(live, name));
    let restored = 0;
    for (const [key, old] of oldKey) {
      if (!(old in before) || !(key in after)) continue;
      after[key] = before[old];
      restored += 1;
    }
    NodeFS.writeFileSync(NodePath.join(live, name), `${JSON.stringify(after, null, 2)}\n`);
    console.log(`${app} ${name}: restored ${restored}`);
  }
}
