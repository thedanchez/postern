#!/usr/bin/env node
// Turns a clean upstream checkout into Postern's vendor tree: drops what Postern does not ship and
// gives the rest its own identity, so it never shares a data folder, port, cookie, variable or
// command with an installed T3 Code. Run through sync.sh; see fork/README.md.
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

const root = NodePath.resolve(process.argv[2] ?? ".");
const git = (...args) =>
  NodeChildProcess.execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });

const removed = NodeFS.readFileSync(NodePath.join(import.meta.dirname, "removed-paths.txt"), "utf8")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line !== "" && !line.startsWith("#"));

// Legal texts name their real owners. The lockfile and vendored references are not ours to edit.
const untouched = [
  /^LICENSE$/,
  /^TRADEMARK\.md$/,
  /^third-party-licenses\//,
  /^\.repos\//,
  /^pnpm-lock\.yaml$/,
  /(^|\/)(LICENSE|NOTICE|THIRD_PARTY_NOTICES)(\.[a-z]+)?$/,
];

// Order matters. Upstream's repository keeps its real name: links to it must stay true.
const rules = [
  [/pingdotgg\/t3code/g, "pingdotgg/\u0000upstream\u0000"],

  // Checkpoint commits must not credit whoever owns that name on GitHub.
  [/t3code@users\.noreply\.github\.com/g, "postern@localhost"],

  // Variables leak from a T3 Code terminal into anything started there.
  [/T3CODE/g, "POSTERN"],
  [/T3_(SERVICE_LAUNCHER|BOOT_SERVICE)/g, "POSTERN_$1"],
  [/\bt3_(service_launcher|boot_service)/g, "postern_$1"],

  [/com\.t3tools\./g, "io.github.thedanchez."],
  [/T3[ -]Code|T3Code|T3-code|T3code/g, "Postern"],
  [/t3code/g, "postern"],

  // The home folder and per-worktree state, but not versions (`-t3.21`) or hosts (`x.t3.codes`).
  [/(?<![\w.-])\.t3(?![\w-]|\.\w)/g, ".postern"],

  // Cookies ignore ports, so two local servers on one host share a jar.
  [/\bt3_(dev_)?session/g, "postern_$1session"],

  [/\bT3Wordmark\b/g, "BrandMark"],

  // The command, its package and everything named after them. `npx t3`, `npm … -g t3` and `t3@x`
  // stay: an unrelated `postern` package exists on npm, and renaming those would fetch it.
  // Upstream's other products keep their names too.
  [/\? "t3" : `t3@/g, '? "\u0000npm\u0000" : `t3@'],
  [/\bt3 code\b/g, "postern"],
  [/\bt3\.(cmd|exe)\b/g, "postern.$1"],
  [/(\\x1b\[1m)t3\b/g, "$1postern"],
  [new RegExp(`(?<=["'\`])t3(?= connect\\b)`, "g"), "postern"],
  // `t3.json` is a file users keep in their projects; a lone backslash makes `\t3` a tab and
  // a 3; `t3[-_ ]?code` matches the MCP server's
  // name, which stays `t3-code`; the other exceptions are hosts.
  [
    /(?<![\w@:-])(?<!npx )(?<!-g )(?<![^\\]\\)t3(?![\w@-]|\[[-_ ]|\.(?:json|codes|tools|chat|gg|\d)| (?:connect|chat|team)\b)/g,
    "postern",
  ],

  [/(?<![A-Za-z0-9.-])3773(?![A-Za-z0-9.-])/g, "4773"],
  [/(?<![A-Za-z0-9.-])13773(?![A-Za-z0-9.-])/g, "14773"],
  [/(?<![A-Za-z0-9.-])5733(?![A-Za-z0-9.-])/g, "6733"],

  [/\u0000upstream\u0000/g, "t3code"],
  [/\u0000npm\u0000/g, "t3"],
];

// Tests that use upstream's names only as sample data (typos, sorting, truncation) and stop
// meaning anything once renamed. restore-sample-tests.sh maintains the list.
const sampleTests = new Set(
  NodeFS.readFileSync(NodePath.join(import.meta.dirname, "sample-tests.txt"), "utf8")
    .split("\n")
    .filter((line) => line !== "" && !line.startsWith("#")),
);

const rewrite = (text) => rules.reduce((out, [from, to]) => out.replace(from, to), text);

for (const entry of removed)
  NodeFS.rmSync(NodePath.join(root, entry), { recursive: true, force: true });

const files = git("ls-files", "-z")
  .split("\0")
  .filter(
    (file) => file !== "" && !sampleTests.has(file) && !untouched.some((rule) => rule.test(file)),
  );

// Settings that name only removed apps: pnpm refuses to install with a patch nothing uses.
const REMOVED_PACKAGES =
  /^ {2}"?(@?alchemy|@alchemy\.run|@distilled\.cloud|@clerk\/expo|@?expo|@?react-native|@react-navigation|nitro-ui)/;
const REMOVED_WORKSPACES = /^ {2}- (apps\/mobile|infra\/)/;
const workspace = NodePath.join(root, "pnpm-workspace.yaml");
const kept = [];
let comments = [];
let dropping = false;
for (const line of NodeFS.readFileSync(workspace, "utf8").split("\n")) {
  if (/^ {2}#/.test(line)) {
    comments.push(line);
    continue;
  }
  // A dropped key takes its nested lines with it.
  dropping =
    REMOVED_PACKAGES.test(line) ||
    REMOVED_WORKSPACES.test(line) ||
    (dropping && /^ {3,}\S/.test(line));
  if (dropping) {
    const patch = /: (patches\/\S+\.patch)$/.exec(line)?.[1];
    if (patch !== undefined) NodeFS.rmSync(NodePath.join(root, patch), { force: true });
  } else {
    kept.push(...comments, line);
  }
  comments = [];
}
NodeFS.writeFileSync(workspace, [...kept, ...comments].join("\n"));

// Code outside the removed paths that reaches into them. Each must match, so a sync stops when
// upstream changes one instead of quietly keeping it.
const cuts = [
  [
    "vite.config.ts",
    'import { remoteCacheUrl } from "./infra/task-cache/src/remoteCache.ts";\n',
    "",
  ],
  [
    "vite.config.ts",
    `// Vite+ supports remote configuration before its published types include it.
const cacheUrl = remoteCacheUrl(import.meta.dirname);
const taskCacheConfig = {
  scripts: false,
  ...(cacheUrl ? { remote: { url: cacheUrl } } : {}),
};
`,
    "const taskCacheConfig = { scripts: false };\n",
  ],
  [
    "scripts/i18n-check.ts",
    '"apps/web", "apps/mobile", "apps/desktop"',
    '"apps/web", "apps/desktop"',
  ],
];
for (const [file, from, to] of cuts) {
  const text = NodeFS.readFileSync(NodePath.join(root, file), "utf8");
  if (!text.includes(from)) throw new Error(`${file} no longer contains:\n${from}`);
  NodeFS.writeFileSync(
    NodePath.join(root, file),
    text.replace(from, () => to),
  );
}

const manifestPath = NodePath.join(root, "package.json");
const manifest = JSON.parse(NodeFS.readFileSync(manifestPath, "utf8"));
for (const [name, command] of Object.entries(manifest.scripts)) {
  if (/mobile|android/.test(name) || /^(dev|start|build):marketing$/.test(name)) {
    delete manifest.scripts[name];
  } else {
    manifest.scripts[name] = command.replace(/vp run --filter @t3tools\/marketing \w+ && /, "");
  }
}
NodeFS.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

let edited = 0;
let moved = 0;
for (const file of files) {
  const absolute = NodePath.join(root, file);
  const stat = NodeFS.lstatSync(absolute, { throwIfNoEntry: false });
  if (stat === undefined) continue;
  if (stat.isFile()) {
    const bytes = NodeFS.readFileSync(absolute);
    // Skip binaries, and text that would not survive a UTF-8 round trip.
    if (!bytes.includes(0)) {
      const text = bytes.toString("utf8");
      if (Buffer.from(text, "utf8").equals(bytes)) {
        const next = rewrite(text);
        if (next !== text) {
          NodeFS.writeFileSync(absolute, next);
          edited += 1;
        }
      }
    }
  }
  const target = rewrite(file);
  if (target !== file) {
    NodeFS.mkdirSync(NodePath.dirname(NodePath.join(root, target)), { recursive: true });
    NodeFS.renameSync(absolute, NodePath.join(root, target));
    moved += 1;
  }
}
console.log(`removed ${removed.length} paths, edited ${edited} files, renamed ${moved}`);
