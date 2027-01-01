# Mohssine Echlaihi — Portfolio

Personal developer portfolio with a dark, terminal / code-editor look.

**Live:** https://mohssineechlaihi.vercel.app

## Features

- **Terminal-style sections** — each section shows a shell command as its title (`whoami`, `cat ~/profile.json`, `tree ~/skills`, `git log`, `ls ~/projects`, `curl api.github.com/...`).
- **Boot sequence** — a short fake boot log plays once per browser session.
- **Interactive terminal** — type `help` anywhere (or use the `>_` button), then run `ls`, `cd <section>`, `cv`, `contact`, `sudo hire-me`, `clear`, `exit`.
- **Command palette** — `Ctrl/Cmd + K` or `/` to jump to sections, open the CV, copy the email or open the terminal.
- **Project cards** — repo-style cards with hand-built SVG architecture diagrams, tech chips, a detail modal with the feature list, `git clone` copy and GitHub links.
- **Live GitHub section** — fetches public repos, stars, followers and language mix at runtime and hides itself if the API is unreachable.
- **CV viewer** — inline PDF preview with EN / FR switch and download.
- **Quick message modal** — step-by-step terminal prompt backed by Formspree, plus a full contact form.
- **Details** — floating dock, scroll progress bar, gutter section rail on wide screens, cursor spotlight and 3D network mesh behind the portrait.
- **Accessible & fast** — self-hosted fonts, inline SVG icons, reduced-motion support, keyboard focus styles, skip link, small WebP hero image.

## Stack

- React 19 + Vite + TypeScript
- Tailwind CSS v4 (CSS-first config in `src/index.css`)
- Framer Motion + Lenis for animation and smooth scrolling
- All content in `public/data/data.json`, fetched at runtime

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Build

```bash
npm run build     # outputs dist/
npm run preview   # serves dist/ locally
npm run lint      # oxlint
node scripts/check-content.mjs # profile and project content checks
```

## Content and configuration

- **Text, skills, projects, experience** → `public/data/data.json` only.
- **Colors and fonts** → `@theme` block at the top of `src/index.css`.
- **Contact form endpoint** → `VITE_FORMSPREE_ENDPOINT` env var (falls back to the endpoint in `src/components/Contact.tsx`).
- **Project screenshots** → set the `image` field of a project in `data.json`; otherwise its SVG diagram is shown. See `ASSETS_REQUIREMENTS.md`.
- See `CLAUDE.md` and `LOOKHERE.md` for project conventions and structure.
