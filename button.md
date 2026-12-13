# Button

Triggers an action. Four visual variants, five states. Pill-shaped, built from tokens only.

## Status

| Size | Figma | Code |
|---|---|---|
| m | built | not yet |
| s, l | planned | not yet |

## Anatomy

An auto-layout row: optional leading icon, label, optional trailing icon. A `state-layer` fills the whole button, sits above the content, and is clipped to the button's shape.

## Props

| Prop | Values | Default |
|---|---|---|
| `variant` | `filled`, `tonal`, `outlined`, `text` | `filled` |
| `size` | `s`, `m`, `l` | `m` |
| `state` | `enabled`, `hover`, `focus`, `pressed`, `disabled` | `enabled` |
| `label` | text | "Button" |
| `icon-leading` | boolean, icon | off |
| `icon-trailing` | boolean, icon | off |

`state` is a design-time property. In code, hover, focus and pressed come from user interaction and `disabled` from the disabled attribute.

## Layout (size m)

| Property | Token |
|---|---|
| Height | `space/10` (40) |
| Horizontal padding | `space/6` (24); on a side with an icon: `space/4` (16) |
| Gap between items | `space/2` (8) |
| Icon size | `space/5` (20) |
| Corner radius | `shape/full` |
| Label | `type/label-large` |

Planned: s = height `space/8`, padding `space/4` (`space/3` with icon), icon `space/4`, label `type/label-medium`. l = height `space/12`, padding `space/6` (`space/4` with icon), icon `space/5`, label `type/title-medium`.

## Colors (enabled)

| Variant | Fill | Label and icon | Stroke | State layer color |
|---|---|---|---|---|
| `filled` | `primary` | `on-primary` | none | `on-primary` |
| `tonal` | `secondary-container` | `on-secondary-container` | none | `on-secondary-container` |
| `outlined` | none | `primary` | 1px `outline` | `primary` |
| `text` | none | `primary` | none | `primary` |

## States

| State | Behavior |
|---|---|
| `enabled` | State layer at 0. |
| `hover` | State layer at `state/hover`. |
| `focus` | State layer at `state/focus`, plus a 2px `primary` ring, offset 2px, outside the button. |
| `pressed` | State layer at `state/pressed`. |
| `disabled` | No state layer. Label and icon: `on-surface` at `state/disabled-content`. `filled` and `tonal`: fill is `on-surface` at `state/disabled-container`. `outlined`: no fill, stroke is `outline` at `state/disabled-container`. `text`: no fill. |

## Do

- Use one `filled` button per view for the main action; use `tonal`, `outlined` or `text` for secondary actions.
- Keep labels short, sentence case, starting with a verb.
- Use an icon only if it clarifies the action.

## Don't

- Don't change fills, text colors or radii by hand; use the variants.
- Don't use `filled` next to another `filled` for equal-weight choices.
- Don't remove the focus ring.
- Don't build a custom hover color; use the state layer.

## Accessibility

- The visible button is 40px high at size m. Give touch targets at least 44–48px (extend the hit area, not the visual).
- Disabled buttons must also be non-interactive and exposed as disabled to assistive technology.
- Label and fill pairs come from the token roles, which are designed to meet contrast requirements. Re-check contrast if you change the seed color.
