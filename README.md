# Markdown Editor

A personal markdown editor for creating files for apps and AI workflows. Hosted at [markdown.goreythings.com](https://markdown.goreythings.com).

Built on [Dillinger](https://github.com/joemccann/dillinger) by Joe McCann — a Next.js 14 markdown editor with Monaco (VS Code) editing engine and live preview.

## Changes from upstream

- Removed all cloud sync integrations (GitHub, Dropbox, Google Drive, OneDrive, Bitbucket)
- Converted to fully static export for shared hosting (no Node.js required at runtime)
- All export and import processing moved client-side (no server API calls)
- Added PDF import via pdf.js (client-side text extraction)
- Added JSON import and export (`{ title, content }` format)
- Removed marketing and SEO content pages
- Removed ads

## Features

- Monaco editor (VS Code engine) with Vim/Emacs keybindings
- Live split-pane markdown preview
- Import: `.md`, `.txt`, `.html`, `.pdf`, `.json`
- Export: Markdown, HTML, Styled HTML, PDF (print dialog), JSON
- Image insertion (base64 embedded)
- Multiple documents with localStorage persistence
- Zen mode, dark theme, keyboard shortcuts

## Requirements

- Node.js 18+
- npm

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build and deploy

```bash
npm run build
```

Outputs a static site to `out/`. Upload the contents of `out/` to any static host.

## Tech stack

| Layer     | Technology   |
|-----------|--------------|
| Framework | Next.js 14   |
| Editor    | Monaco       |
| Styling   | Tailwind CSS |
| State     | Zustand      |

## License

MIT — see [LICENSE](LICENSE).
