<div align="center">

# frame.

**A compact, browser-based YouTube thumbnail editor.**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![No backend](https://img.shields.io/badge/backend-none-d7ff3e)](#privacy)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

<img src="docs/preview.png" alt="frame. thumbnail studio interface" width="100%" />

</div>

## Overview

**frame.** is a minimalist thumbnail studio that runs entirely in the browser. Compose a 1280 × 720 YouTube preview from images, text, and built-in SVG stickers, fine-tune every layer, preview it inside a mock YouTube interface, check it at true search-result size with a CTR checklist, and export a ready-to-upload PNG, JPG, or WebP — no account, backend, or server-side upload required.

The editor is built around a single idea: a background image is not a special entity. It is just a layer that fills the canvas and sits at the bottom of the stack.

Work is autosaved locally as you edit, so a reload never loses your composition.

## Features

### Canvas

- Fixed **1280 × 720** artboard with a true 16:9 aspect ratio.
- Automatic fit-to-window scaling plus manual zoom from 25% to 400%.
- Pixel-precise positioning with X / Y / W / H controls.
- Drag, resize, and rotate layers directly on the canvas.
- Multi-selection and groups can be resized and rotated as one unit.
- Hold `Shift` while resizing to keep proportions, or while rotating to snap to 15° steps.
- Hold `Alt` while dragging to duplicate the selection in place.
- Toggle a **grid**, **rule of thirds**, and **title-safe area** on the artboard. Overlays are canvas-only and never exported.
- Pinch, `Ctrl` + wheel, or `Ctrl` + `+` / `-` to zoom from 25% to 400%; `Ctrl` + `0` resets.
- Snapping to canvas edges, centers, and other layers, with visual guides.
- Six quick placement actions: left, center, right, top, middle, bottom.
- Drag and drop images straight onto the canvas.
- Shift-click layers (on the canvas or in the layer list) for multi-selection.
- Marquee selection: drag on empty canvas space to select overlapping layers.
- Align six edges or distribute three or more layers evenly.
- Group layers so they select and move as one unit.
- Smart snap guides for moves and resizes: canvas edges, thirds, center, and every other layer's edges and centers.
- Eyedropper color picker with a magnifier HUD, available on text, background, outline, shadow, and gradient stops. Sampling uses the offscreen canvas renderer, so it works with any image on the artboard.

### Stickers

- Built-in SVG sticker library with no backend or downloads.
- Shapes: arrow, circle, frame, badge.
- Labels: `NEW`, `LIVE`, `TOP`, `24/7`.
- Emoji, bursts, and accent plates.
- Every sticker is inserted as a regular image layer, so it can be resized, rotated, filtered, or duplicated like any other image.

### Backgrounds

- Solid colors with a curated palette.
- Ten gradient presets, a custom angle, and a random gradient generator.
- Upload any image and turn it into a full-canvas background with one click.
- Background images stay regular layers: move, crop, filter, or replace them at any time.

### Text

- 12 built-in Google Fonts: Montserrat, Inter, Manrope, Oswald, Roboto Condensed, Rubik, Unbounded, Russo One, Bebas Neue, Playfair Display, Caveat, and Press Start 2P.
- Google Fonts loader with 80+ curated families, category filters, search, and support for custom family names.
- Loaded fonts are persisted in the browser and restored automatically on the next visit.
- Font size, weight (400–900), bold, italic, and uppercase.
- Left, center, and right alignment, plus **top / middle / bottom** vertical alignment.
- **Fit to box** sizes the text to its frame; **auto-fit** keeps it fitted while you type or resize the frame.
- Double-click a headline on the canvas to edit it in place.
- Line height, tracking, and text color.
- Recent colors and a saved brand palette, available from every color field.
- Text background plate with color, opacity, padding, and corner radius.
- Outline and shadow **presets** for one-click looks, with full manual controls underneath.
- Save text formatting as reusable style presets, with thumbnail previews and custom names.
- Style manager to edit, rename, delete, export, and import styles as JSON.

### Images

- Cover, fit, and stretch framing modes.
- Non-destructive crop dialog with a draggable frame and Free, 1:1, 4:5, and 16:9 aspect ratios.
- Rotate the image 90° left or right while cropping.
- **Replace image** swaps the photo while keeping the frame, crop, radius, and filters.
- **Fill canvas** resizes the frame to the full 1280 × 720 artboard in place.
- Rounded corners.
- Horizontal and vertical flip.
- Filters: brightness, contrast, saturation, hue, blur, grayscale, and sepia.
- Color overlay for darkening or tinting busy backgrounds.

### YouTube preview

- Toggle a YouTube interface overlay directly over the canvas: title, channel avatar, view count, and duration badge.
- **Desktop** and **Mobile 1:1** modes, including the mobile feed crop guide.
- The overlay is a DOM-only layer and never appears in the exported PNG.

### CTR check — search-results preview

- Opens a realistic YouTube search-results page with your thumbnail placed in the first result.
- Your thumbnail renders at its true **168 × 94 px** search-result size, surrounded by competing results for an honest comparison.
- **Dark** and **Light** themes, plus **Desktop** and **Mobile** layouts.
- A live CTR checklist scores the composition on headline size, font weight, title length, text contrast, background visual, canvas clipping, safe-area margins, and overall clutter.
- The preview is a modal only — it never affects the artboard or the exported file.

### Templates

- Save the current composition as a reusable layout template.
- Template library with thumbnails, naming, and apply/delete actions.
- Text style presets and layout templates are stored separately from projects, so they survive **New project**.
- Both libraries persist in IndexedDB with a localStorage fallback.

### Projects and autosave

- Every change is autosaved to IndexedDB in the current browser.
- The last project is restored automatically when you reopen the app.
- A rolling autosave backup keeps a slightly older version; restore it from the project library with one click and a confirmation.
- The **Projects** library keeps named snapshots with thumbnails, layer counts, and timestamps.
- Save the current composition under a name, then reopen, rename, duplicate, or delete snapshots. Opening one asks before replacing a non-empty canvas.
- Google Fonts used by a restored or imported project are loaded automatically.
- **New**, **Open**, and **Save** project actions live in the top bar.
- Projects are portable `.json` files with embedded images, so a composition can be backed up or moved to another browser.
- A small status indicator shows **Saving…**, **Saved**, or **Not saved**.

### Layers and history

- Layer list with thumbnails, visibility toggles, and z-order controls.
- Shift-click or `Ctrl` / `Cmd`-click to select several layers at once.
- Drag rows to reorder layers, and collapse groups to keep the list compact.
- Arrow keys, `Home`, `End`, `Enter`, and `Space` navigate and select layers from the list.
- Copy and paste layers with `Ctrl` / `Cmd` + `C` / `V`; pasting an image from the OS clipboard adds it to the canvas.
- Lock a layer to prevent accidental moves and resizing.
- Rename layers inline (double-click a layer name) or from the inspector.
- Group badges show which layers belong together; groups can be collapsed.
- Bring to front, send to back, move up, move down, duplicate, and delete.
- Deleting a layer or clearing the canvas shows a toast with an **Undo** action.
- Grouped undo / redo, so a drag, slider adjustment, or typing session is a single history step.
- Full keyboard workflow for power users, with a `?` shortcut reference.

### Export

- Exports **PNG**, **JPG**, or **WebP** with a single renderer.
- Quality slider for JPG and WebP.
- **1×** (1280 × 720) or **2×** (2560 × 1440) output.
- Full-canvas export or **selection only**, cropped to the selected layers, with the exact output dimensions shown before export.
- Editable download file name; the chosen format is appended automatically and unsafe characters are removed.
- Copy the full canvas — or just the current selection — straight to the clipboard as a PNG.
- JPG selection exports let you pick a **white**, **transparent**, or **custom** fill for areas outside the selected layers.
- Rendering is done with the Canvas 2D API, not a DOM screenshot, so the output is crisp and predictable.
- Text, shadows, outlines, background plates, image crops, filters, flips, and rounded corners are reproduced in the exported file.
- Default downloads are named `frame-thumbnail-YYYY-MM-DD.png` until you change the file name.

## Tech stack

| Layer      | Choice                                      |
| ---------- | ------------------------------------------- |
| UI         | React 19                                    |
| Build tool | Vite 8                                      |
| Icons      | lucide-react                                |
| Styling    | Hand-written CSS with custom properties     |
| Export     | Canvas 2D API                               |
| State      | Local React state + a small undo/redo store |
| Autosave   | IndexedDB (localStorage fallback)           |
| Backend    | None                                        |

## Getting started

### Requirements

- **Node.js** `^20.19.0` or `>=22.12.0` (required by Vite 8)
- **npm** 10 or newer

### Install and run

```bash
git clone https://github.com/<your-username>/frame-thumbnail-studio.git
cd frame-thumbnail-studio
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Production build

```bash
npm run build
npm run preview
```

The optimized build is written to `dist/`.

### Quality checks

```bash
npm run lint       # ESLint
npm run format     # Prettier
npm test           # Vitest unit tests
npm run test:e2e   # Playwright end-to-end tests
```

The Playwright suite starts its own dev server on port 4173. If Chromium is installed in a
non-standard location, point `PLAYWRIGHT_CHROMIUM_PATH` at the executable before running
`npm run test:e2e`.

## Usage

1. **Start with a background.** Upload an image, pick a solid color, or choose a gradient.
2. **Add a headline.** Click **Text**, type your title, then adjust the font, size, weight, color, and shadow.
3. **Add supporting elements.** Upload additional images as stickers or accents, or open the **sticker library** for ready-made arrows, labels, emoji, and bursts. Use **Set as background** to promote any image to a full-canvas layer.
4. **Arrange the composition.** Drag layers on the canvas, resize with the handles, and use the alignment buttons or arrow keys for precision. Select several layers to align, distribute, or group them.
5. **Check the preview.** Toggle **Preview** to see the title, avatar, and duration overlay, then switch between Desktop and Mobile 1:1. Open **CTR check** to view the thumbnail at true search-result size, try dark/light and desktop/mobile layouts, and review the checklist.
6. **Export.** Click **Export**, choose PNG, JPG, or WebP, set the size and quality, name the file, then download — or copy the canvas or selection to your clipboard as a PNG. Use **Projects** for browser snapshots and backup restore, or **Save project** for a portable `.json` backup.

## Keyboard shortcuts

| Action                         | Shortcut                                               |
| ------------------------------ | ------------------------------------------------------ |
| Undo                           | `Ctrl` / `Cmd` + `Z`                                   |
| Redo                           | `Ctrl` / `Cmd` + `Shift` + `Z` or `Ctrl` / `Cmd` + `Y` |
| Export (PNG / JPG / WebP)      | `Ctrl` / `Cmd` + `S`                                   |
| Save project (.json)           | `Ctrl` / `Cmd` + `Shift` + `S`                         |
| Open project (.json)           | `Ctrl` / `Cmd` + `O`                                   |
| Select all layers              | `Ctrl` / `Cmd` + `A`                                   |
| Group selection                | `Ctrl` / `Cmd` + `G`                                   |
| Ungroup selection              | `Ctrl` / `Cmd` + `Shift` + `G`                         |
| Duplicate selected layer       | `Ctrl` / `Cmd` + `D`                                   |
| Copy selected layers           | `Ctrl` / `Cmd` + `C`                                   |
| Paste layers / clipboard image | `Ctrl` / `Cmd` + `V`                                   |
| Delete selected layer(s)       | `Delete` or `Backspace`                                |
| Nudge selected layer(s)        | Arrow keys                                             |
| Nudge by 10 px                 | `Shift` + Arrow keys                                   |
| Add or remove from selection   | `Shift` + click                                        |
| Duplicate while dragging       | `Alt` + drag                                           |
| Keep proportions on resize     | `Shift` + resize                                       |
| Snap rotation to 15°           | `Shift` + rotate                                       |
| Edit text on the canvas        | Double-click a text layer                              |
| Toggle YouTube preview         | `P`                                                    |
| Open CTR check                 | `C`                                                    |
| Eyedropper for active target   | `I`                                                    |
| Zoom in / out                  | `Ctrl` / `Cmd` + `+` / `-`                             |
| Reset zoom                     | `Ctrl` / `Cmd` + `0`                                   |
| Keyboard shortcut reference    | `?`                                                    |
| Deselect                       | `Esc`                                                  |

## Project structure

```text
frame-thumbnail-studio/
├── docs/
│   └── preview.png
├── src/
│   ├── components/
│   │   ├── CanvasStage.jsx    # Canvas rendering, transforms, inline text, overlays, zoom
│   │   ├── ColorPickerTool.jsx # Color panel with eyedropper overlay and magnifier
│   │   ├── CropDialog.jsx     # Draggable crop frame, aspect ratios, 90° rotation
│   │   ├── ErrorBoundary.jsx  # Crash screen with recovery actions
│   │   ├── ExportDialog.jsx   # Format, size, quality, scope, and clipboard export
│   │   ├── FontLoader.jsx     # Google Fonts browser, search, loading, and persistence
│   │   ├── HotkeysDialog.jsx  # Keyboard shortcut reference grouped by task (?)
│   │   ├── Inspector.jsx      # Thin router for the inspector panels
│   │   ├── inspector/         # Text, image, multi-selection, canvas, and layer controls
│   │   ├── LayersPanel.jsx    # Layer list, drag sorting, groups, keyboard navigation
│   │   ├── ProjectsDialog.jsx # Saved project snapshots and autosave backup restore
│   │   ├── SearchResultsPreview.jsx # CTR check: mock search page and checklist
│   │   ├── StickerLibrary.jsx # Built-in SVG sticker browser
│   │   ├── TemplateLibrary.jsx # Saved layout templates
│   │   ├── TemplateNameDialog.jsx # Naming dialog for saved templates
│   │   ├── TextStyleDialog.jsx # Style manager: edit, rename, delete, import/export
│   │   ├── TopBar.jsx         # Brand, projects, preview, history, export
│   │   └── ui.jsx             # Reusable controls: sliders, color fields, switches
│   ├── lib/
│   │   ├── colors.js          # Recent colors and saved brand palette
│   │   ├── editor.js          # Layer model, stickers, crop math, fonts, presets
│   │   ├── exportThumbnail.js # Canvas 2D renderer, formats, selection export, clipboard
│   │   ├── eyedropper.jsx     # Eyedropper provider and pixel-sampling context
│   │   ├── files.js           # Image reading, dimensions, and clipboard helpers
│   │   ├── storage.js         # IndexedDB autosave, projects, styles, and templates
│   │   ├── useFocusTrap.js    # Dialog focus containment
│   │   ├── useHistory.js      # Grouped undo/redo store
│   │   ├── useHotkeys.js      # Global keyboard shortcuts
│   │   ├── useLayerActions.js # Layer mutations: add, copy, group, align, replace
│   │   ├── usePersistence.js  # Autosave, backup, and restore
│   │   ├── useProjects.js     # Named project snapshot lifecycle
│   │   └── useTemplates.js    # Template lifecycle
│   ├── App.jsx                # Application composition and state orchestration
│   ├── main.jsx               # React entry point
│   └── styles.css             # Dark minimalist UI
├── tests/
│   ├── unit/                  # Vitest unit tests
│   └── e2e/                   # Playwright end-to-end tests
├── .gitignore
├── .prettierignore
├── .prettierrc.json
├── eslint.config.js
├── index.html
├── LICENSE
├── package.json
├── package-lock.json
├── playwright.config.js
├── README.md
├── vite.config.js
└── vitest.config.js
```

## Available scripts

| Command            | Description                                |
| ------------------ | ------------------------------------------ |
| `npm run dev`      | Start the Vite development server with HMR |
| `npm run build`    | Create a production build in `dist/`       |
| `npm run preview`  | Preview the production build locally       |
| `npm run lint`     | Run ESLint over the project                |
| `npm run format`   | Format the project with Prettier           |
| `npm test`         | Run the Vitest unit tests                  |
| `npm run test:e2e` | Run the Playwright end-to-end tests        |

## Privacy

All image processing, autosave, and image generation happen locally in the browser. Files are read with the `FileReader` API, rendered to an offscreen canvas, and autosaved to IndexedDB — nothing is sent to a server.

## License

Released under the [MIT License](LICENSE).
