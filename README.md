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

**frame.** is a minimalist thumbnail studio that runs entirely in the browser. Compose a 1280 × 720 YouTube preview from images and text, fine-tune every layer, and export a ready-to-upload PNG — no account, backend, or server-side upload required.

The editor is built around a single idea: a background image is not a special entity. It is just a layer that fills the canvas and sits at the bottom of the stack.

## Features

### Canvas

- Fixed **1280 × 720** artboard with a true 16:9 aspect ratio.
- Automatic fit-to-window scaling plus manual zoom from 25% to 400%.
- Pixel-precise positioning with X / Y / W / H controls.
- Drag, resize, and rotate layers directly on the canvas.
- Hold `Shift` while rotating to snap to 15° steps.
- Snapping to canvas edges, centers, and other layers, with visual guides.
- Six quick placement actions: left, center, right, top, middle, bottom.
- Drag and drop images straight onto the canvas.

### Backgrounds

- Solid colors with a curated palette.
- Ten gradient presets, a custom angle, and a random gradient generator.
- Upload any image and turn it into a full-canvas background with one click.
- Background images stay regular layers: move, crop, filter, or replace them at any time.

### Text

- 12 Google Fonts: Montserrat, Inter, Manrope, Oswald, Roboto Condensed, Rubik, Unbounded, Russo One, Bebas Neue, Playfair Display, Caveat, and Press Start 2P.
- Font size, weight (400–900), bold, italic, and uppercase.
- Left, center, and right alignment.
- Line height, tracking, and text color.
- Text background plate with color, opacity, padding, and corner radius.
- Outline with adjustable color and width.
- Drop shadow with color, opacity, blur, and X / Y offset.

### Images

- Cover, fit, and stretch framing modes.
- Rounded corners.
- Horizontal and vertical flip.
- Filters: brightness, contrast, saturation, hue, blur, grayscale, and sepia.
- Color overlay for darkening or tinting busy backgrounds.

### Layers and history

- Layer list with thumbnails, visibility toggles, and z-order controls.
- Bring to front, send to back, move up, move down, duplicate, and delete.
- Grouped undo / redo, so a drag, slider adjustment, or typing session is a single history step.
- Full keyboard workflow for power users.

### Export

- Exports a **1280 × 720 PNG** at full canvas resolution.
- Rendering is done with the Canvas 2D API, not a DOM screenshot, so the output is crisp and predictable.
- Text, shadows, outlines, background plates, image filters, flips, and rounded corners are reproduced in the exported file.
- The download is named with the current date: `frame-thumbnail-YYYY-MM-DD.png`.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19 |
| Build tool | Vite 8 |
| Icons | lucide-react |
| Styling | Hand-written CSS with custom properties |
| Export | Canvas 2D API |
| State | Local React state + a small undo/redo store |
| Backend | None |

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

## Usage

1. **Start with a background.** Upload an image, pick a solid color, or choose a gradient.
2. **Add a headline.** Click **Text**, type your title, then adjust the font, size, weight, color, and shadow.
3. **Add supporting elements.** Upload additional images as stickers or accents. Use **Set as background** to promote any image to a full-canvas layer.
4. **Arrange the composition.** Drag layers on the canvas, resize with the handles, and use the alignment buttons or arrow keys for precision.
5. **Export.** Click **Download PNG** and upload the result to YouTube.

## Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Undo | `Ctrl` / `Cmd` + `Z` |
| Redo | `Ctrl` / `Cmd` + `Shift` + `Z` or `Ctrl` / `Cmd` + `Y` |
| Export PNG | `Ctrl` / `Cmd` + `S` |
| Duplicate selected layer | `Ctrl` / `Cmd` + `D` |
| Delete selected layer | `Delete` or `Backspace` |
| Nudge selected layer | Arrow keys |
| Nudge by 10 px | `Shift` + Arrow keys |
| Deselect | `Esc` |

## Project structure

```text
frame-thumbnail-studio/
├── docs/
│   └── preview.png
├── src/
│   ├── components/
│   │   ├── CanvasStage.jsx    # Canvas rendering, drag, resize, rotate, snapping
│   │   ├── Inspector.jsx      # Text, image, and canvas property panels
│   │   ├── LayersPanel.jsx    # Layer list, visibility, and ordering
│   │   ├── TopBar.jsx         # Brand, history controls, export button
│   │   └── ui.jsx             # Reusable controls: sliders, color fields, switches
│   ├── lib/
│   │   ├── editor.js          # Layer model, fonts, presets, CSS helpers
│   │   ├── exportThumbnail.js # Canvas 2D renderer and PNG download
│   │   └── useHistory.js      # Grouped undo/redo store
│   ├── App.jsx                # Application state and keyboard shortcuts
│   ├── main.jsx               # React entry point
│   └── styles.css             # Dark minimalist UI
├── .gitignore
├── index.html
├── LICENSE
├── package.json
├── package-lock.json
├── README.md
└── vite.config.js
```

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with HMR |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Privacy

All image processing and PNG generation happen locally in the browser. Files are read with the `FileReader` API and rendered to an offscreen canvas — nothing is sent to a server.

## License

Released under the [MIT License](LICENSE).
