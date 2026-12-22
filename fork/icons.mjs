#!/usr/bin/env node
// Draws Postern's icon over every brand asset upstream ships, keeping the file names so the code
// that loads them stays unchanged. Run from the repository root: node fork/icons.mjs
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeModule from "node:module";
import { encodePngIco, WINDOWS_ICON_SIZES } from "../scripts/lib/icon-export.ts";

const root = NodePath.resolve(import.meta.dirname, "..");
const pnpm = NodePath.join(root, "node_modules/.pnpm");
const sharpDir = NodeFS.readdirSync(pnpm).find((name) => name.startsWith("sharp@"));
if (sharpDir === undefined) throw new Error("sharp is not installed");
const sharp = NodeModule.createRequire(
  NodePath.join(pnpm, sharpDir, "node_modules/sharp/package.json"),
)("sharp");

// An archway with a keyhole, on a 24-unit grid.
export const MARK =
  "M3 22V11a9 9 0 0 1 18 0v11h-4.5V11a4.5 4.5 0 0 0-9 0v11zM12 9.75a2.25 2.25 0 0 1 1.2 4.15V22h-2.4v-8.1A2.25 2.25 0 0 1 12 9.75z";

const brands = {
  prod: {
    mark: "#f2c879",
    ground: "#14201d",
    ios: "black-ios",
    mac: "black-macos",
    universal: "black-universal",
    web: "t3-black-web",
    windows: "t3-black-windows",
  },
  nightly: {
    mark: "#f2c879",
    ground: "#26213d",
    ios: "nightly-ios",
    mac: "nightly-macos",
    universal: "nightly-universal",
    web: "nightly-web",
    windows: "nightly-windows",
  },
  dev: {
    mark: "#14201d",
    ground: "#f2c879",
    ios: "blueprint-ios",
    mac: "blueprint-macos",
    universal: "blueprint-universal",
    web: "blueprint-web",
    windows: "blueprint-windows",
  },
};

/** The mark centred on a body of `size - 2 * inset`; its own box is 18 by 20 units. */
const svg = ({ mark, ground }, { size = 1024, inset = 0, radius = 0, fill = 0.55 }) => {
  const body = size - 2 * inset;
  const scale = (body * fill) / 20;
  const x = size / 2 - 12 * scale;
  const y = size / 2 - 12 * scale;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect x="${inset}" y="${inset}" width="${body}" height="${body}" rx="${body * radius}" fill="${ground}"/><path transform="translate(${x} ${y}) scale(${scale})" d="${MARK}" fill="${mark}"/></svg>`,
  );
};
const png = (source, size) =>
  sharp(source).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
const ico = async (source, sizes) =>
  encodePngIco(
    await Promise.all(sizes.map(async (size) => ({ size, contents: await png(source, size) }))),
  );

for (const [name, brand] of Object.entries(brands)) {
  const dir = NodePath.join(root, "assets", name);
  const write = (file, contents) => NodeFS.writeFileSync(NodePath.join(dir, file), contents);
  const square = svg(brand, {});
  const rounded = svg(brand, { radius: 0.225 });
  // Tiny sizes need the mark to fill more of the tile.
  const small = svg(brand, { radius: 0.2, fill: 0.76 });
  write(`${brand.ios}-1024.png`, await png(square, 1024));
  // macOS expects an 824-pixel body inset 100 pixels on each side.
  write(`${brand.mac}-1024.png`, await png(svg(brand, { inset: 100, radius: 0.225 }), 1024));
  write(`${brand.universal}-1024.png`, await png(rounded, 1024));
  write(`${brand.windows}.ico`, await ico(rounded, WINDOWS_ICON_SIZES));
  const web = {
    "favicon.ico": await ico(small, [16, 32, 48]),
    "favicon-16x16.png": await png(small, 16),
    "favicon-32x32.png": await png(small, 32),
    "apple-touch-180.png": await png(square, 180),
    "icon-192x192.png": await png(rounded, 192),
    "icon-512x512.png": await png(rounded, 512),
  };
  for (const [file, contents] of Object.entries(web)) {
    write(`${brand.web}-${file}`, contents);
    if (name === "dev") {
      const target = file === "apple-touch-180.png" ? "apple-touch-icon.png" : file;
      NodeFS.writeFileSync(NodePath.join(root, "apps/web/public", target), contents);
    }
  }

  const composer = NodePath.join(dir, "app-icon.icon");
  NodeFS.rmSync(NodePath.join(composer, "Assets"), { recursive: true, force: true });
  NodeFS.mkdirSync(NodePath.join(composer, "Assets"), { recursive: true });
  const scale = (1024 * 0.55) / 20;
  const offset = 512 - 12 * scale;
  NodeFS.writeFileSync(
    NodePath.join(composer, "Assets/text.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><path transform="translate(${offset} ${offset}) scale(${scale})" d="${MARK}" fill="${brand.mark}"/></svg>\n`,
  );
  const channel = (at) => (parseInt(brand.ground.slice(at, at + 2), 16) / 255).toFixed(5);
  NodeFS.writeFileSync(
    NodePath.join(composer, "icon.json"),
    `${JSON.stringify(
      {
        fill: { solid: `srgb:${channel(1)},${channel(3)},${channel(5)},1.00000` },
        groups: [
          {
            layers: [{ "image-name": "text.svg", name: "Mark" }],
            shadow: { kind: "neutral", opacity: 0.5 },
            translucency: { enabled: false, value: 0.5 },
          },
        ],
        "supported-platforms": { circles: ["watchOS"], squares: "shared" },
      },
      null,
      2,
    )}\n`,
  );
}
NodeFS.writeFileSync(
  NodePath.join(root, "assets/prod/logo.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="${MARK}"/></svg>\n`,
);

// The installer window art carries upstream's mark in a nested <svg>.
for (const channel of ["latest", "nightly"]) {
  const file = NodePath.join(root, `apps/desktop/resources/dmg/dmg-background-${channel}.svg`);
  const art = NodeFS.readFileSync(file, "utf8");
  const nested = /<svg x="32" y="23"[^>]*fill="([^"]+)"[^>]*>[\s\S]*?<\/svg>/;
  if (!nested.test(art)) throw new Error(`${file} no longer carries a nested mark`);
  NodeFS.writeFileSync(
    file,
    art.replace(
      nested,
      (_, fill) =>
        `<svg x="32" y="23" width="30" height="18" viewBox="0 0 24 24" fill="${fill}">\n    <path d="${MARK}"/>\n  </svg>`,
    ),
  );
}
