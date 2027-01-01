---
name: Luthor
tagline: A TypeScript-first rich-text editor for React, built on Lexical.
seoTitle: Rich-text editor for React
headline: An editor you can ship today and own forever.
highlights:
  - Polished presets that work on day one
  - A headless, typed runtime for full control
  - Markdown in, Markdown out, losslessly
  - React, Next.js, Astro, Vite and Remix
type: library
status: stable
license: MIT
repo: https://github.com/lyfie-org/luthor
npm: "@lyfie/luthor"
site: https://www.luthor.fyi
docs: https://www.luthor.fyi/docs/getting-started/
install: npm install @lyfie/luthor react react-dom
accent: "#0a84ff"
logo: ../../assets/logos/luthor.png
cover: ../../assets/shots/luthor-editor.webp
coverAlt: "The Luthor editor with its formatting toolbar, inserting a heading with a slash command"
points: [Presets, Headless, Lexical, TypeScript]
order: 2
featured: true
---

Luthor is a rich-text editor ecosystem for teams that want a modern developer
experience without editor lock-in. It ships as two packages, so you can start
fast and go deep later.

## Two packages, one editor

- **`@lyfie/luthor`** — plug-and-play presets with a polished UI, for shipping
  quickly with almost no setup.
- **`@lyfie/luthor-headless`** — the typed extension runtime underneath, for
  when your product needs full control of every pixel.

## Why it exists

Editors are where products quietly lock people in: proprietary formats, paid
tiers for basic features, UI you cannot change. Luthor is MIT-licensed, built on
Meta's [Lexical](https://lexical.dev), works with React, Next.js, Astro, Vite and
Remix, and round-trips Markdown losslessly.

## Proven in production

Luthor is the editor inside [Papyra](/projects/papyra/) — its slash commands,
tables and embeds all run on it. Lyfie builds on its own tools, so the rough
edges get found and fixed here first.
