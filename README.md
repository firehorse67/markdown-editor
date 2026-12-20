# Markdown Editor

A personal markdown editor for creating files for apps and AI workflows. Hosted at [markdown.goreyapps.com](https://markdown.goreyapps.com).

A Next.js 16 markdown editor with Monaco (VS Code) editing engine and live preview.

## Changes from upstream

- Removed all cloud sync integrations (GitHub, Dropbox, Google Drive, OneDrive, Bitbucket)
- Converted to fully static export (no server code at runtime)
- All export and import processing moved client-side (no server API calls)
- Added PDF import via pdf.js (client-side text extraction)
- Added JSON import and export (`{ title, content }` format)
- Removed marketing and SEO content pages
- Removed ads

## Features

- Monaco editor (VS Code engine), self-hosted, with optional Vim keybindings
- Works offline as an installable PWA (no CDN dependencies)
- Live split-pane markdown preview
- Import: `.md`, `.txt`, `.html`, `.pdf`, `.json`
- Export: Markdown, HTML, Styled HTML, PDF (print dialog), JSON
- Image insertion (base64 embedded)
- Multiple documents with localStorage persistence
- Zen mode, dark theme, keyboard shortcuts

## Requirements

- Node.js 24 (see `.node-version`)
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

Outputs a static site to `out/`. It's hosted on Cloudflare Workers as static files
(`wrangler.jsonc`), with security and caching headers in `public/_headers`. To try the build
the way Cloudflare serves it:

```bash
npx wrangler dev
```

Cloudflare builds and deploys every push to `main` (build `npm run build`, deploy
`npx wrangler deploy`). Each pull request gets a preview at `<branch>.markdown.goreyapps.com`,
which needs a Cloudflare sign-in; the main site is public.

All documents stay in the browser's local storage: nothing is uploaded. The hosted site counts visits with Google Analytics (through Google Tag Manager, `GTM-T686C64L`, loaded by `public/analytics.js`), which isn't sent your documents, their names or the links you click in them; any other copy loads nothing.

## Tech stack

| Layer     | Technology   |
|-----------|--------------|
| Framework | Next.js 16   |
| Editor    | Monaco       |
| Styling   | Tailwind CSS |
| State     | Zustand      |

## License

MIT — see [LICENSE](LICENSE).
