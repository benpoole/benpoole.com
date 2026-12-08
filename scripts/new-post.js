#!/usr/bin/env node
// Creates a new post file with front matter filled in.
//
//   npm run new -- "My Post Title"          -> weblog/my-post-title.md
//   npm run new -- "My Post Title" --html   -> weblog/my-post-title.html
import fs from 'node:fs';
import path from 'node:path';
import site from '../site.config.js';
import { slugify } from './util.js';

const args = process.argv.slice(2);
const asHtml = args.includes('--html');
const title = args.filter((a) => !a.startsWith('--')).join(' ').trim();

if (!title) {
  console.error('Usage: npm run new -- "Post title" [--html]');
  process.exit(1);
}

const slug = slugify(title);
const dir = path.resolve(import.meta.dirname, '..', site.postsDir);
const clash = ['.md', '.html'].map((ext) => path.join(dir, slug + ext)).find((f) => fs.existsSync(f));
if (!slug || clash) {
  console.error(clash ? `A post with this name already exists: ${path.relative(process.cwd(), clash)}` : 'Title has no usable characters');
  process.exit(1);
}

// Local time with UTC offset, e.g. 2026-12-08T15:39:00+00:00
function localIsoTimestamp(d = new Date()) {
  const pad = (n) => String(Math.abs(n)).padStart(2, '0');
  const offset = -d.getTimezoneOffset();
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` +
    `${offset >= 0 ? '+' : '-'}${pad(Math.trunc(offset / 60))}:${pad(offset % 60)}`
  );
}

const frontMatter = `---
title: ${JSON.stringify(title)}
timestamp: ${localIsoTimestamp()}
tags:
category:
---
`;
const body = asHtml ? '<p>Write your post here.</p>\n' : 'Write your post here.\n';
const file = path.join(dir, slug + (asHtml ? '.html' : '.md'));

fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(file, `${frontMatter}\n${body}`);
console.log(`Created ${path.relative(process.cwd(), file)}`);
