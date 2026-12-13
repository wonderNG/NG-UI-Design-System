# Design System

Visual foundation for my apps. Based on Material Design 3, with Untitled UI as a second reference.
Atomic Design: atoms and molecules are built only from the tokens below.

## Structure

| Path | What it is |
|---|---|
| `tokens/` | Design tokens in W3C DTCG JSON. The single source of truth. |
| `docs/components/` | One spec per component (anatomy, props, states, token mapping). |
| `AGENTS.md` | Rules for any AI building UI with this system. `CLAUDE.md` points to it. |
| `scripts/generate-tokens.cjs` | Generates `tokens/` from a seed color. `npm install && npm run tokens` |
| `figma-plugin/` | Development plugin that imports `tokens/` into Figma as variables and text styles. |

## Token layers

1. **Reference** (`reference.json`): raw tonal palettes (primary, secondary, tertiary, error, success, warning, neutral). Never used directly in components.
2. **System** (`system.light.json`, `system.dark.json`): semantic color roles (`primary`, `on-surface`, `surface-container`, ...). Components use these.
3. **Layout** (`layout.json`): spacing (4px grid), shape, elevation, font primitives (family, weight, size, line height, tracking), type presets, disabled opacities.

Rules: never hardcode a color, size or font value. Components reference System and Layout tokens only.

## Seed and fonts

- Seed color: `#68448E` (purple). Change `SEED` in the script and re-run to regenerate every palette.
- UI font: Source Sans 3. Change `FONT_FAMILY` in the script.

## Import into Figma (desktop app)

1. Plugins → Development → Import plugin from manifest → `figma-plugin/manifest.json`
2. Run *Token Importer (DTCG)* and select the four JSON files from `tokens/`.
3. Re-running updates existing variables by name; it does not delete variables you removed from the tokens.

On the free plan, Light and Dark become two collections (one mode per collection). On a paid plan they become two modes of one `System` collection.
