// Generates the design tokens (W3C DTCG JSON) into ../tokens
// Usage: npm install && npm run tokens
// Change SEED (and the status colors) below, re-run, then re-import in Figma with the plugin.

const fs = require("fs");
const path = require("path");
const { CorePalette, TonalPalette, Hct, Blend, hexFromArgb, argbFromHex } = require("@material/material-color-utilities");

const SEED = "#68448E";
const STATUS = { success: "#2E7D32", warning: "#F59E0B" };
// Material can shift custom colors toward the seed hue (max 15°). Off by default: it pushes warning
// toward orange/red (too close to error) and success toward teal, which hurts recognizability.
const HARMONIZE_STATUS = false;
const FONT_FAMILY = "Source Sans 3";

const seedArgb = argbFromHex(SEED);
const core = CorePalette.of(seedArgb);
const pal = {
  primary: core.a1, secondary: core.a2, tertiary: core.a3,
  neutral: core.n1, "neutral-variant": core.n2, error: core.error,
};
for (const [name, hex] of Object.entries(STATUS)) {
  const argb = argbFromHex(hex);
  const hct = Hct.fromInt(HARMONIZE_STATUS ? Blend.harmonize(argb, seedArgb) : argb);
  pal[name] = TonalPalette.fromHueAndChroma(hct.hue, 48);
}

const TONES = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 98, 99, 100];
const NEUTRAL_TONES = [0, 4, 6, 10, 12, 17, 20, 22, 24, 30, 40, 50, 60, 70, 80, 87, 90, 92, 94, 95, 96, 98, 99, 100];
const color = (hex) => ({ $type: "color", $value: hex.toUpperCase() });

// ---------- Layer 1: reference (raw palettes) ----------
const ref = { $description: `Reference tokens: raw tonal palettes generated from seed ${SEED} (Material 3 tonal-spot method; success and warning from fixed status hues). Never use directly in components.`, color: {} };
for (const [name, p] of Object.entries(pal)) {
  ref.color[name] = {};
  for (const t of name.startsWith("neutral") ? NEUTRAL_TONES : TONES) ref.color[name][t] = color(hexFromArgb(p.tone(t)));
}
ref.color.seed = color(SEED);

// ---------- Layer 2: system (semantic roles, light/dark) ----------
const alias = (v) => ({ $type: "color", $value: v });
const a = (p, t) => `{ref.color.${p}.${t}}`;
function roles(mode) {
  const L = mode === "light";
  const accent = (n) => ({
    [n]: alias(a(n, L ? 40 : 80)),
    [`on-${n}`]: alias(a(n, L ? 100 : 20)),
    [`${n}-container`]: alias(a(n, L ? 90 : 30)),
    [`on-${n}-container`]: alias(a(n, L ? 10 : 90)),
  });
  return {
    $description: `System tokens (${mode}): semantic color roles. Components reference these.`,
    color: {
      ...accent("primary"), ...accent("secondary"), ...accent("tertiary"),
      ...accent("error"), ...accent("success"), ...accent("warning"),
      background: alias(a("neutral", L ? 98 : 6)),
      "on-background": alias(a("neutral", L ? 10 : 90)),
      surface: alias(a("neutral", L ? 98 : 6)),
      "on-surface": alias(a("neutral", L ? 10 : 90)),
      "surface-variant": alias(a("neutral-variant", L ? 90 : 30)),
      "on-surface-variant": alias(a("neutral-variant", L ? 30 : 80)),
      "surface-dim": alias(a("neutral", L ? 87 : 6)),
      "surface-bright": alias(a("neutral", L ? 98 : 24)),
      "surface-container-lowest": alias(a("neutral", L ? 100 : 4)),
      "surface-container-low": alias(a("neutral", L ? 96 : 10)),
      "surface-container": alias(a("neutral", L ? 94 : 12)),
      "surface-container-high": alias(a("neutral", L ? 92 : 17)),
      "surface-container-highest": alias(a("neutral", L ? 90 : 22)),
      outline: alias(a("neutral-variant", L ? 50 : 60)),
      "outline-variant": alias(a("neutral-variant", L ? 80 : 30)),
      "inverse-surface": alias(a("neutral", L ? 20 : 90)),
      "inverse-on-surface": alias(a("neutral", L ? 95 : 20)),
      "inverse-primary": alias(a("primary", L ? 80 : 40)),
      scrim: alias(a("neutral", 0)),
      shadow: alias(a("neutral", 0)),
    },
  };
}

// ---------- Layer 3: layout (spacing, shape, type, elevation) ----------
const dim = (px) => ({ $type: "dimension", $value: `${px}px` });
const fromList = (list, fn) => Object.fromEntries(list.map((x) => [x, fn(x)]));

const space = Object.fromEntries(Object.entries({ 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 }).map(([k, v]) => [k, dim(v)]));
const shape = Object.fromEntries(Object.entries({ none: 0, "extra-small": 4, small: 8, medium: 12, large: 16, "extra-large": 28, full: 9999 }).map(([k, v]) => [k, dim(v)]));
const elevation = Object.fromEntries([0, 1, 3, 6, 8, 12].map((v, i) => [i, dim(v)]));
// State layers: an overlay in the component's content color (e.g. on-primary over primary) at these opacities.
const state = {
  hover: { $type: "number", $value: 0.08 },
  focus: { $type: "number", $value: 0.1 },
  pressed: { $type: "number", $value: 0.1 },
  dragged: { $type: "number", $value: 0.16 },
  "disabled-content": { $type: "number", $value: 0.38 },
  "disabled-container": { $type: "number", $value: 0.12 },
};

const font = {
  family: { brand: { $type: "fontFamily", $value: FONT_FAMILY } },
  weight: Object.fromEntries(Object.entries({ light: 300, regular: 400, medium: 500, semibold: 600, bold: 700 }).map(([k, v]) => [k, { $type: "fontWeight", $value: v }])),
  size: fromList([11, 12, 14, 16, 22, 24, 28, 32, 36, 45, 57], dim),
  "line-height": fromList([16, 20, 24, 28, 32, 36, 40, 44, 52, 64], dim),
  tracking: { tight: dim(-0.25), normal: dim(0), wide: dim(0.25), wider: dim(0.5) },
};

// Presets pair the primitives above. Rule for tracking: 16px+ normal, 12–14px wide, 11–12px labels wider.
const P = (size, lh, tracking, weight) => ({
  $type: "typography",
  $value: {
    fontFamily: "{font.family.brand}",
    fontWeight: `{font.weight.${weight}}`,
    fontSize: `{font.size.${size}}`,
    lineHeight: `{font.line-height.${lh}}`,
    letterSpacing: `{font.tracking.${tracking}}`,
  },
});
const type = {
  "display-large": P(57, 64, "tight", "regular"), "display-medium": P(45, 52, "normal", "regular"), "display-small": P(36, 44, "normal", "regular"),
  "headline-large": P(32, 40, "normal", "regular"), "headline-medium": P(28, 36, "normal", "regular"), "headline-small": P(24, 32, "normal", "regular"),
  "title-large": P(22, 28, "normal", "regular"), "title-medium": P(16, 24, "normal", "medium"), "title-small": P(14, 20, "wide", "medium"),
  "body-large": P(16, 24, "normal", "regular"), "body-medium": P(14, 20, "wide", "regular"), "body-small": P(12, 16, "wide", "regular"),
  "label-large": P(14, 20, "wide", "medium"), "label-medium": P(12, 16, "wider", "medium"), "label-small": P(11, 16, "wider", "medium"),
};

const layout = {
  $description: "Layout tokens: spacing (4px grid), shape, font primitives (family, weight, size, line height, tracking), type presets, elevation levels, state-layer and disabled opacities. Mode-independent.",
  font, space, shape, type, elevation, state,
};

const outDir = path.join(__dirname, "..", "tokens");
fs.mkdirSync(outDir, { recursive: true });
const write = (name, obj) => fs.writeFileSync(path.join(outDir, name), JSON.stringify(obj, null, 2) + "\n");
write("reference.json", ref);
write("system.light.json", roles("light"));
write("system.dark.json", roles("dark"));
write("layout.json", layout);

const h = (n, t) => hexFromArgb(pal[n].tone(t));
console.log("Tokens written to", outDir);
for (const n of ["primary", "success", "warning"]) console.log(n.padEnd(8), "tone40", h(n, 40), "tone90", h(n, 90), "tone80", h(n, 80));
