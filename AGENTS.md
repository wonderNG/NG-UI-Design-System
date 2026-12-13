# AGENTS.md — rules for any AI (or human) building UI with this design system

This repo is the visual foundation for my apps. Material Design 3 is the base; Untitled UI is a secondary reference.
Follow these rules in every language and framework.

## Source of truth

- `tokens/*.json` (W3C DTCG format). Everything visual comes from here.
- `docs/components/*.md`: one spec per component (anatomy, props, states, token mapping).
- If code and a spec disagree, the spec wins. If a spec and the tokens disagree, the tokens win.

## Token layers

1. **Reference** (`tokens/reference.json`): raw palettes. **Never use in components.**
2. **System** (`tokens/system.light.json`, `system.dark.json`): semantic color roles (`primary`, `on-primary`, `surface-container`, ...). Same names in both modes; only values differ.
3. **Layout** (`tokens/layout.json`): spacing, shape, elevation, font primitives, type presets, opacities.

## Rules

1. **Never hardcode** a color, size, radius, font, line height, tracking or opacity. Use a token. If none fits, say so and propose a new token instead of inventing a value.
2. **Colors**: only System roles. A fill and its text come as a pair (`primary` + `on-primary`, `secondary-container` + `on-secondary-container`). Never put `on-*` text on a fill that isn't its pair.
3. **Spacing**: only `space/*` (4px grid). Corners: only `shape/*`. Pill-shaped controls use `shape/full`.
4. **Typography**: use a type preset (`type/body-large`, `type/label-large`, ...). Do not mix primitives by hand unless defining a new preset.
5. **Interaction states** are state layers, not new colors: an overlay in the component's content color, at `state/hover` (0.08), `state/focus` (0.10), `state/pressed` (0.10), `state/dragged` (0.16). Disabled: container at `state/disabled-container` (0.12) of `on-surface`, content at `state/disabled-content` (0.38) of `on-surface`.
6. **Opacity units**: tokens are 0–1 (CSS, Swift, Compose). Figma variables use 0–100; the Figma plugin converts. Never copy a Figma percentage into code.
7. **Focus** must always be visible: 2px ring in `primary`, offset 2px, outside the component.
8. **Light and dark** share role names. Never branch on mode inside a component; switch the token set.
9. **Naming**: component properties use lowercase, hyphenated names (`variant`, `size`, `state`, `icon-leading`). Keep the same names in every framework.

## Building a component

1. Read its spec in `docs/components/`.
2. Map every visual property to a token as listed in the spec.
3. Implement variants and states as specified; do not add variants that aren't in the spec.
4. Check: no raw hex, no raw px outside tokens, no raw font values.

## Translating to a new language or framework

Keep the same props and state names. Re-implement the component from its spec and the tokens, then compare against the reference implementation (React, once it exists). Platform differences (focus handling, animation, accessibility APIs) are expected; the visual result is not allowed to drift.

## Current status

- Tokens: done (seed `#68448E`, font Source Sans 3).
- Components: Button (size m) specified; sizes s and l planned.
- Not built yet: CSS/Tailwind/native outputs generated from tokens, coded components.
