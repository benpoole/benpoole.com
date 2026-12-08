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
| `npm run deploy` | Build the **last commit** and rsync it to `DEPLOY_TARGET` |
| `npm run hooks:install` | Deploy automatically after every commit on `main` |

Deploy settings live in `.deploy.env` (git-ignored):

```sh
DEPLOY_TARGET="user@host:/path/to/webroot/"
RSYNC_FLAGS=""   # e.g. "--delete" to remove files no longer in the build
```

Site-wide settings (title, URL, which root files are copied) are in `site.config.js`; page markup is in `scripts/templates.js`.
