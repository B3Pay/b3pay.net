/**
 * Draws the raster brand images from the SVGs in public/brand/:
 *
 *   public/apple-touch-icon.png   180×180   the app icon, square (iOS rounds it)
 *   public/icon-192.png           192×192   the app icon, rounded
 *   public/icon-512.png           512×512   the app icon, rounded
 *   public/icon-maskable-512.png  512×512   the app icon, square, for maskable use
 *   public/og.png                 1280×640  the dark lockup, for link previews
 *   public/og-meant.png           1280×640  Meant's dark lockup, its tagline and one line on
 *                                           what it is, for the Meant page's previews
 *
 *     npm run brand:images
 *
 * Run it when a brand SVG or a card's text changes and commit the images:
 * neither the build nor the site draws or fetches anything. The SVGs are
 * outlined, and the cards' text is set from the fonts in scripts/fonts/ only,
 * so the result does not depend on the fonts of the machine that runs this.
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = join(ROOT, "public");
const SURFACE = "#121110"; // --surface, dark (src/styles/tokens.css)
const BRAND = "#f0b35a"; // --brand, dark
const INK = "#f1ede6"; // --ink, dark
const INK_MUTED = "#a39c91"; // --ink-muted, dark

const FONTS = join(ROOT, "scripts/fonts");
const FONT = {
  loadSystemFonts: false,
  fontFiles: [join(FONTS, "SchibstedGrotesk-Bold.ttf"), join(FONTS, "SchibstedGrotesk-Regular.ttf")],
  defaultFontFamily: "Schibsted Grotesk",
};

const render = (svg, width) => new Resvg(svg, { fitTo: { mode: "width", value: width }, font: FONT }).render().asPng();

/** Text for an SVG document: the five characters XML reserves, escaped. */
const xml = (text) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

/** An SVG document as a nested <svg> placed at x, y with the given size. */
const place = (svg, { x, y, width, height }) =>
  svg
    .replace(/<\?xml[^>]*>/, "")
    .replace(/<svg\b([^>]*)>/, (_, attributes) => `<svg${attributes.replace(/\s(?:x|y|width|height)="[^"]*"/g, "")} x="${x}" y="${y}" width="${width}" height="${height}">`);

async function main() {
  const icon = await readFile(join(PUBLIC, "brand/b3pay-app-icon.svg"), "utf8");
  const lockup = await readFile(join(PUBLIC, "brand/b3pay-lockup-dark.svg"), "utf8");
  if (!/rx="22"/.test(icon)) throw new Error("brand/b3pay-app-icon.svg: expected its tile to have rx=\"22\"; update this script with the new shape");
  const square = icon.replace(/rx="22"/, 'rx="0"');

  // Meant's lockup is copied from B3Pay/Meant (website/assets/), with its light twin.
  const meant = await readFile(join(ROOT, "src/assets/meant-lockup-dark.svg"), "utf8");

  // A lockup centred on the dark surface, over a short brand bar. The B3Pay
  // lockup's own box is 193×48, Meant's 194×48; at 720 wide either fills the
  // card's middle.
  const card = (svg, box) => {
    const width = 720;
    const height = Math.round((width * box.height) / box.width);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 640" width="1280" height="640">
  <rect width="1280" height="640" fill="${SURFACE}"/>
  ${place(svg, { x: (1280 - width) / 2, y: (640 - height) / 2, width, height })}
  <rect x="${(1280 - 96) / 2}" y="${(640 + height) / 2 + 56}" width="96" height="6" rx="3" fill="${BRAND}"/>
</svg>`;
  };

  // A product's card: its lockup above its tagline and one line on what it
  // is, centred, over the same brand bar. X shows a card about 500 wide, so
  // the tagline (68 here) reads at about 27 there and the line (38) at about 15.
  const productCard = (svg, box, { tagline, line }) => {
    const width = 340;
    const height = Math.round((width * box.height) / box.width);
    const top = Math.round((640 - (height + 256)) / 2); // the lockup's top to the bar's bottom, centred
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 640" width="1280" height="640">
  <rect width="1280" height="640" fill="${SURFACE}"/>
  ${place(svg, { x: (1280 - width) / 2, y: top, width, height })}
  <text x="640" y="${top + height + 120}" text-anchor="middle" font-family="Schibsted Grotesk" font-weight="700" font-size="68" letter-spacing="-1.4" fill="${INK}">${xml(tagline)}</text>
  <text x="640" y="${top + height + 186}" text-anchor="middle" font-family="Schibsted Grotesk" font-weight="400" font-size="38" fill="${INK_MUTED}">${xml(line)}</text>
  <rect x="${(1280 - 96) / 2}" y="${top + height + 250}" width="96" height="6" rx="3" fill="${BRAND}"/>
</svg>`;
  };

  const outputs = [
    ["apple-touch-icon.png", render(square, 180)],
    ["icon-192.png", render(icon, 192)],
    ["icon-512.png", render(icon, 512)],
    ["icon-maskable-512.png", render(square, 512)],
    ["og.png", render(card(lockup, { width: 193, height: 48 }), 1280)],
    [
      "og-meant.png",
      render(
        productCard(meant, { width: 194, height: 48 }, {
          tagline: "What you meant is what runs.",
          line: "A terms guard for an AI agent’s signing key.",
        }),
        1280,
      ),
    ],
  ];
  for (const [name, png] of outputs) {
    await writeFile(join(PUBLIC, name), png);
    console.log(`brand  public/${name}  ${png.length} bytes`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
