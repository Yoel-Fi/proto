# Menora Proto

A URL-driven interactive prototype tool for Menora Mivtachim. Renders fully styled, interactive Hebrew RTL form pages from a JSON definition embedded in the URL hash fragment.

## How It Works

1. A JSON page definition is placed after `#` in the URL
2. The app parses the JSON and renders an interactive form using the Menora design system
3. Forms support validation, multi-column layouts, and multiple page layouts

```
https://proto.menora.app/#{"title":"כותרת","components":[...]}
```

## Supported Components

| Type | Description | Has Validation |
|------|-------------|:-:|
| `input` | Text input (underline style). Supports `text`, `number`, `email`, `tel`, `password` | Yes |
| `select` | Dropdown with string options | Yes |
| `radio` | Horizontal radio button group (2-3 options) | Yes |
| `checkbox` | Single checkbox with label | Yes |
| `date` | Date picker (YYYY-MM-DD) | Yes |
| `segmented` | Pill-style toggle picker (2-3 options) | Yes |
| `text` | Static text block with typography style | No |
| `divider` | Horizontal line separator | No |
| `alert` | Info or error message box | No |
| `button` | Action button (can trigger validation) | No |
| `tabs` | Tab bar for section switching | No |
| `group` | Multi-column grid wrapper for child components | No |

## Validation Rules

Applied via the `validation` object on input/select/radio/checkbox/date components:

- `required` — field must not be empty
- `type` — `numeric`, `alpha`, `email`, `israeliId` (Luhn check-digit)
- `min` / `max` — numeric range
- `minLength` / `maxLength` — character count
- `pattern` — regex match
- `values` — allowlist of accepted values
- `message` — custom Hebrew error message override

## Layouts

- **`card`** (default) — centered white card with shadow, max-width 568px
- **`full`** — full-width, no card wrapper
- **`sidebar`** — step indicator sidebar + card content area

## Page-Level Properties

| Property | Required | Default | Description |
|----------|:--------:|---------|-------------|
| `title` | yes | — | Page heading |
| `subtitle` | no | — | Subheading below title |
| `layout` | no | `card` | `card`, `full`, or `sidebar` |
| `submitLabel` | no | `שליחה` | Submit button text |
| `submitAction` | no | `validate` | `validate` or `none` |
| `dir` | no | `rtl` | Text direction |

## Text Styles

Use the `style` property on `text` components:

**Design system tokens:** `heading-hero`, `heading-page`, `heading-section`, `heading-card`, `body-lg`, `body-md`, `body-sm`, `footnote`

**Legacy aliases (MUI):** `h5`, `subtitle1`, `subtitle2`, `body1` (default), `body2`, `caption`

## Built-In Features

- **Edit mode** — click the pencil button (bottom-left) to open a JSON editor panel
- **Share URL** — copy a shareable URL from the edit panel
- **Validation feedback** — errors scroll to first invalid field with a toast message
- **Responsive** — breakpoints at 1023px and 650px matching Menora production

## Development

```bash
npm install
npm run dev      # Start dev server
npm run build    # Production build
npm run preview  # Preview production build
```

## Design System

The app implements the Menora Mivtachim production design system:

- **Fonts:** Almoni (body), SimplerPro (newest app inputs/CTAs)
- **Colors:** Purple `#684eed` (brand), Yellow `#ffd028` (CTAs), Ink `#37374e` (text)
- **Inputs:** MUI underline style (no boxed fields)
- **Buttons:** Flat yellow pill, 40px radius (claims-app generation)
- **Direction:** RTL-first, center-dominant alignment

Full design system specification: see `DESIGN.md`.
URL schema and LLM instructions: see `PROTO_SCHEMA.md`.
