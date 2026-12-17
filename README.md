# benpoole.com

Static site plus a tiny flat-file weblog builder (Node ≥ 20.11, two dependencies: `gray-matter`, `markdown-it`).

## Writing posts

One file per post in `weblog/`, either Markdown (`.md`) or an HTML fragment (`.html`). The file name is the post's URL slug: `weblog/my-post.md` → `/weblog/my-post/`.

```yaml
---
title: "My post"
timestamp: 2026-12-08T15:39:00+00:00
tags: one, two, three     # comma-delimited
category: Tech            # defaults to "Uncategorised"
---
Post content…
```

Posts migrated from the old single-page `weblog.html` also carry `legacy_id: <old anchor>`. The build turns these into a small `weblog.html` redirect page, so old `weblog.html#anchor` links land on the right post. Rename those files freely: the redirects follow.

`npm run new -- "My Post Title"` (add `--html` for HTML) creates the file with the front matter filled in. Non-post files in `weblog/` (e.g. images) are copied through unchanged.

## Commands

| Command | What it does |
| --- | --- |
| `npm run build` | Build the working tree into `_site/` |
| `npm run serve` | Build, then preview at http://localhost:8080/weblog/ |
| `npm run new -- "Title"` | Create a new post file |

## Publishing

The site is hosted on GitHub Pages. Every push to `main` runs `.github/workflows/pages.yml`, which builds the site from scratch and publishes `_site/`. Commits you haven't pushed are never published. You can also start a deploy by hand from the repo's **Actions** tab ("Deploy to GitHub Pages" → *Run workflow*).

One-off setup on GitHub: **Settings → Pages → Source: GitHub Actions**, and set the custom domain (`benpoole.com`) on the same page. Links in the templates are root-relative (`/style.css`), so the site must be served from a domain root, not from a `github.io/<repo>/` subpath.

## Configuration

Site-wide settings (title, URL, which root files are copied) are in `site.config.js`; page markup is in `scripts/templates.js`.
