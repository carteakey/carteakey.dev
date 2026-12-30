# carteakey.dev

[![Netlify Status](https://api.netlify.com/api/v1/badges/08c07e6f-a368-433c-908f-be5c7b37c60e/deploy-status)](https://app.netlify.com/sites/starlit-brigadeiros-b87f35/deploys)
[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](./LICENSE)

My personal site: blog posts, short notes, local AI benchmarks, and whatever else I'm tinkering with.

[A quiet corner of the internet](./MANIFESTO.md) is the manifesto for what I write, build, and share here.

Live at [carteakey.dev](https://carteakey.dev). [/more/](https://carteakey.dev/more/) lists every section.

## What's in it

- **Writing**: [posts](https://carteakey.dev/blog/), [notes](https://carteakey.dev/notes/) and [snippets](https://carteakey.dev/snippets/), all in Markdown. Each one is labelled human, AI-assisted or AI-generated.
- **Charts and sketches**: charts are drawn as SVG at build time, and every post gets its own sketch.
- **[Life in data](https://carteakey.dev/data/)**: reading, films, music, games and workouts.
- **[Ask the blog](https://carteakey.dev/ask/)**: a small terminal that answers questions from the site's own pages. It uses keyword search plus whichever LLM is up, including the one in my homelab. Details in [docs/AGENTCART.md](./docs/AGENTCART.md).

## Built with

| Part | What I use |
| :--- | :--- |
| Site generator | [Eleventy 3](https://www.11ty.dev/) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com/) |
| Interactivity | [Alpine.js](https://alpinejs.dev/) |
| Hosting | [Netlify](https://www.netlify.com/), with functions for upvotes, reactions, the newsletter and `/ask/` |
| Fonts | Fraunces, Iosevka Aile, Ioskeley Mono, Caveat and Press Start 2P, all self-hosted |
| Comments | [Giscus](https://giscus.app/) |

## Running it

```sh
pnpm install
pnpm start      # http://localhost:8080
```

Before pushing:

```sh
pnpm test
pnpm run build
pnpm run check  # checks the built site too, so build first
```

`pnpm install` also turns on a pre-commit hook that runs the content and design checks.

Working on the code, or pointing an agent at it? Start with [AGENTS.md](./AGENTS.md).

## License

Original code, prose, benchmarks, and assets in this repository are licensed under [MITNC-1.1](./LICENSE) (`LicenseRef-MITNC-1.1`). Vendored third-party skills, fonts, and attributed assets retain their own licenses under `.agents/skills/`, `src/static/fonts/`, and `config/licenses/`.
