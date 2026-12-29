# Pairlane design system

Open `index.html` in a browser. It is one self-contained page with the logo options, colours, type, states, icons and every mockup at laptop and phone size. The app uses this design: its colours are in `src/app/globals.css` and its icons and logo in `src/components/icons.tsx`.

| Path | What it is |
| --- | --- |
| `index.html` | The page to look at |
| `tokens.css` | Colours, radii, shadow and motion, ready to replace the `@theme` block in `src/app/globals.css` |
| `contrast.md` | Every contrast figure |
| `logo/` | Mark, lockup, single-colour versions, favicon, app icon and the two other concepts |
| `icons/` | One SVG per icon |
| `art/` | The background pictures, two for each theme, drawn by `build/art.mjs` |
| `fonts/` | Figtree and Geist Mono with their licences |
| `build/` | Sources |

After changing anything in `build/`, run `node design/build/build.mjs`. It stops with an error if a colour pair falls below its contrast minimum.

## Rules

- Every screen works in both themes. Dark is the default in the CSS; `class="light"` on `<html>` switches everything, code included. New visitors get their device's setting.
- Theme and code size change only your own screen. Language belongs to the room.
- Languages, the problem picker, SQL tables, the frontend preview and the system design writing area are designs here. The features themselves are built separately.
- Green and red mean a test result or a problem, nothing else, and always come with a word and an icon.
- The lit edge is for the video tile only.
- `line` is for dividers. Buttons and fields use `edge`, which meets the 3:1 minimum.
- Sample names, messages and dates in the mockups are invented. The people are drawings. The test results come from running that code in the live app.
- Only `ink`, `panel`, `raised`, `line`, `fg`, `mute`, `accent`, `ok` and `bad` exist in the app today. `edge`, `primary`, `on-primary`, `focus` and `warn` are new, and so are the `--code-*` and `--person-*` names.

## Before adopting it

Tailwind scans this folder for class names because it sits in the project. Add `@source not "../../design";` to `src/app/globals.css` so none of it reaches the live stylesheet.

Fonts and the wordmark: Figtree and Geist Mono are under the SIL Open Font License 1.1. The wordmark is Figtree SemiBold converted to outlines by `build/wordmark.mjs`.
